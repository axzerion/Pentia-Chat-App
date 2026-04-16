package com.patri.pentiachatapp

import android.app.ActivityManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.util.Log
import androidx.core.app.NotificationCompat
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage

class PushNotificationService : FirebaseMessagingService() {

  override fun onNewToken(token: String) {
    super.onNewToken(token)
    Log.d(TAG, "FCM token refreshed: $token")

  }

  override fun onMessageReceived(remoteMessage: RemoteMessage) {
    super.onMessageReceived(remoteMessage)

    Log.d(
      TAG,
      "Received FCM message. data=${remoteMessage.data} notification=${remoteMessage.notification}",
    )

    if (isAppInForeground()) {
      Log.d(TAG, "Skipping native notification because the app is in foreground.")
      return
    }

    val roomId = remoteMessage.data["roomId"] ?: return
    val title = remoteMessage.data["title"] ?: "New chat message"
    val body = remoteMessage.data["body"] ?: "Open the room to read it."
    val deepLink = remoteMessage.data["deepLink"] ?: buildDeepLink(
      roomId = roomId,
      messageId = remoteMessage.data["messageId"],
    )

    showLocalNotification(title = title, body = body, deepLink = deepLink)
  }

  private fun showLocalNotification(title: String, body: String, deepLink: String) {
    createNotificationChannel()

    val notification = NotificationCompat.Builder(this, CHANNEL_ID)
      .setSmallIcon(R.mipmap.ic_launcher)
      .setContentTitle(title)
      .setContentText(body)
      .setStyle(NotificationCompat.BigTextStyle().bigText(body))
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setAutoCancel(true)
      .setContentIntent(createContentIntent(deepLink))
      .build()

    val notificationManager =
      getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

    notificationManager.notify(System.currentTimeMillis().toInt(), notification)
  }

  private fun createContentIntent(deepLink: String): PendingIntent {
    val intent = Intent(Intent.ACTION_VIEW, Uri.parse(deepLink), this, MainActivity::class.java)
      .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)

    return PendingIntent.getActivity(
      this,
      deepLink.hashCode(),
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  private fun createNotificationChannel() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
      return
    }

    val notificationManager =
      getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

    val channel = NotificationChannel(
      CHANNEL_ID,
      getString(R.string.default_notification_channel_name),
      NotificationManager.IMPORTANCE_HIGH,
    ).apply {
      description = "Notifications for new chat messages"
    }

    notificationManager.createNotificationChannel(channel)
  }

  private fun isAppInForeground(): Boolean {
    val activityManager = getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
    val appProcesses = activityManager.runningAppProcesses ?: return false

    return appProcesses.any { processInfo ->
      processInfo.importance == ActivityManager.RunningAppProcessInfo.IMPORTANCE_FOREGROUND &&
        processInfo.processName == packageName
    }
  }

  private fun buildDeepLink(roomId: String, messageId: String?): String {
    val roomSegment = Uri.encode(roomId)
    val messageQuery = messageId?.let { "?messageId=${Uri.encode(it)}" } ?: ""

    return "pentiachat://room/$roomSegment$messageQuery"
  }

  private companion object {
    const val CHANNEL_ID = "chat_messages"
    const val TAG = "PushNotificationSvc"
  }
}
