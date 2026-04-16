import { PermissionsAndroid, Platform } from 'react-native';
import { FirebaseMessagingTypes } from '@react-native-firebase/messaging';
import { Unsubscribe } from '../../../shared/types';
import {
  getMessagingModule,
  logMissingMessagingModule,
} from './messagingModule';
import { NotificationService } from './NotificationService';

// Wraps Firebase Messaging permission, token, and subscription APIs.
export class FcmNotificationService implements NotificationService {
  async hasPermission(): Promise<boolean> {
    if (Platform.OS !== 'android') {
      return true;
    }

    if (Platform.Version < 33) {
      return true;
    }

    return PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
  }

  async requestPermission(): Promise<boolean> {
    if (Platform.OS !== 'android') {
      return true;
    }

    if (Platform.Version >= 33) {
      const result = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
      );

      if (result !== PermissionsAndroid.RESULTS.GRANTED) {
        return false;
      }
    }

    return true;
  }

  async getToken(): Promise<string | null> {
    const messaging = getMessagingModule();

    if (!messaging) {
      logMissingMessagingModule('token retrieval');
      return null;
    }

    await messaging().registerDeviceForRemoteMessages();

    return messaging().getToken();
  }

  subscribeToTokenRefresh(listener: (token: string) => void): Unsubscribe {
    const messaging = getMessagingModule();

    if (!messaging) {
      logMissingMessagingModule('token refresh subscription');
      return () => {};
    }

    return messaging().onTokenRefresh(listener);
  }

  subscribeToForegroundMessages(
    listener: (message: FirebaseMessagingTypes.RemoteMessage) => void,
  ): Unsubscribe {
    const messaging = getMessagingModule();

    if (!messaging) {
      logMissingMessagingModule('foreground message subscription');
      return () => {};
    }

    return messaging().onMessage(listener);
  }
}

export const fcmNotificationService = new FcmNotificationService();
