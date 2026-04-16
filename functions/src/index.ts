import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { logger } from 'firebase-functions';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';

initializeApp();

const db = getFirestore();
const messaging = getMessaging();
const USER_DEVICES_SUBCOLLECTION = 'devices';
const ROOM_NOTIFICATION_PREFERENCES_SUBCOLLECTION = 'notificationPreferences';
const CHAT_MESSAGE_OPEN_ACTION = 'PENTIA_CHAT_OPEN_ROOM';

interface ChatMessageDocument {
  id?: string;
  text?: string;
  imageUrl?: string;
  senderId?: string;
  senderName?: string;
  type?: 'text' | 'image';
}

interface NotificationPreferenceDocument {
  enabled?: boolean;
  userId?: string;
}

interface UserDeviceDocument {
  token?: string;
}

function getNotificationBody(message: ChatMessageDocument): string {
  // Chooses a readable fallback when the message contains only an image.
  const trimmedText = message.text?.trim();

  if (trimmedText) {
    return trimmedText;
  }

  if (message.type === 'image' || message.imageUrl) {
    return 'Sent a photo';
  }

  return 'New message';
}

// Sends room notifications to opted-in users when new chat messages are created.
export const notifyRoomParticipants = onDocumentCreated(
  'chatRooms/{roomId}/messages/{messageId}',
  async event => {
    // Fans out one new chat message event to all opted-in room participants.
    const snapshot = event.data;

    if (!snapshot) {
      logger.warn('Message creation trigger ran without snapshot data.');
      return;
    }

    const roomId = event.params.roomId;
    const messageId = event.params.messageId;
    const message = snapshot.data() as ChatMessageDocument;
    const senderId = message.senderId?.trim();

    if (!senderId) {
      logger.warn('Skipping notification fan-out because senderId was missing.', {
        roomId,
        messageId,
      });
      return;
    }

    const [roomSnapshot, preferenceSnapshots] = await Promise.all([
      db.collection('chatRooms').doc(roomId).get(),
      db
        .collection('chatRooms')
        .doc(roomId)
        .collection(ROOM_NOTIFICATION_PREFERENCES_SUBCOLLECTION)
        .where('enabled', '==', true)
        .get(),
    ]);

    const targetUserIds = preferenceSnapshots.docs
      .map(documentSnapshot => {
        const data = documentSnapshot.data() as NotificationPreferenceDocument;

        return data.userId ?? documentSnapshot.id;
      })
      .filter(userId => typeof userId === 'string' && userId.length > 0)
      .filter(userId => userId !== senderId);

    if (targetUserIds.length === 0) {
      logger.info('No opted-in recipients found for chat room notification.', {
        roomId,
        messageId,
      });
      return;
    }

    const deviceSnapshots = await Promise.all(
      targetUserIds.map(userId =>
        db
          .collection('users')
          .doc(userId)
          .collection(USER_DEVICES_SUBCOLLECTION)
          .get(),
      ),
    );
    const tokenDocuments = deviceSnapshots.flatMap(deviceSnapshot => deviceSnapshot.docs);
    const tokens = tokenDocuments
      .map(documentSnapshot => {
        const data = documentSnapshot.data() as UserDeviceDocument;

        return {
          token: data.token?.trim(),
          ref: documentSnapshot.ref,
        };
      })
      .filter(
        (
          tokenEntry,
        ): tokenEntry is {
          token: string;
          ref: FirebaseFirestore.DocumentReference;
        } => {
          return typeof tokenEntry.token === 'string' && tokenEntry.token.length > 0;
        },
      );

    if (tokens.length === 0) {
      logger.info('No device tokens found for opted-in recipients.', {
        roomId,
        messageId,
        targetUserIds,
      });
      return;
    }

    const roomName =
      (typeof roomSnapshot.get('name') === 'string' && roomSnapshot.get('name')) ||
      'Chat room';
    const senderName = message.senderName?.trim() || 'Someone';
    const notificationBody = getNotificationBody(message);
    const notificationTitle = roomName;
    const notificationText = `${senderName}: ${notificationBody}`;
    const deepLink = `pentiachat://room/${encodeURIComponent(roomId)}?messageId=${encodeURIComponent(messageId)}`;
    const response = await messaging.sendEachForMulticast({
      tokens: tokens.map(tokenEntry => tokenEntry.token),
      notification: {
        title: notificationTitle,
        body: notificationText,
      },
      data: {
        type: 'chat_message',
        roomId,
        messageId,
        senderId,
        title: notificationTitle,
        body: notificationText,
        deepLink,
      },
      android: {
        priority: 'high',
        notification: {
          clickAction: CHAT_MESSAGE_OPEN_ACTION,
          channelId: 'chat_messages',
        },
      },
    });

    if (response.failureCount === 0) {
      logger.info('Sent chat room notification.', {
        roomId,
        messageId,
        recipientCount: response.successCount,
      });
      return;
    }

    const invalidTokenRefs = response.responses
      .map((sendResponse, index) => {
        if (sendResponse.success) {
          return null;
        }

        const errorCode = sendResponse.error?.code;

        if (
          errorCode === 'messaging/invalid-registration-token' ||
          errorCode === 'messaging/registration-token-not-registered'
        ) {
          return tokens[index]?.ref ?? null;
        }

        logger.error('Failed to send chat notification to device token.', {
          roomId,
          messageId,
          errorCode,
          errorMessage: sendResponse.error?.message,
        });
        return null;
      })
      .filter(
        (
          value,
        ): value is FirebaseFirestore.DocumentReference => value !== null,
      );

    if (invalidTokenRefs.length > 0) {
      await Promise.all(invalidTokenRefs.map(documentRef => documentRef.delete()));
      logger.info('Removed invalid device tokens after FCM send failure.', {
        roomId,
        messageId,
        removedTokenCount: invalidTokenRefs.length,
      });
    }
  },
);
