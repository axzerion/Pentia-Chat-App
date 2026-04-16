import {
  getMessagingModule,
  logMissingMessagingModule,
} from './messagingModule';

let hasRegisteredBackgroundHandler = false;

// Registers the background message handler for incoming push notifications.
export function registerBackgroundMessagingHandler(): void {
  if (hasRegisteredBackgroundHandler) {
    return;
  }

  const messaging = getMessagingModule();

  if (!messaging) {
    logMissingMessagingModule('background handler registration');
    return;
  }

  messaging().setBackgroundMessageHandler(async remoteMessage => {
    console.log('Received background FCM message.', remoteMessage.messageId);
  });
  hasRegisteredBackgroundHandler = true;
}
