import { FirebaseMessagingTypes } from '@react-native-firebase/messaging';
import { Unsubscribe } from '../../../shared/types';

// Describes the push-notification service operations used by the app.
export interface NotificationService {
  hasPermission(): Promise<boolean>;
  requestPermission(): Promise<boolean>;
  getToken(): Promise<string | null>;
  subscribeToTokenRefresh(listener: (token: string) => void): Unsubscribe;
  subscribeToForegroundMessages(
    listener: (message: FirebaseMessagingTypes.RemoteMessage) => void,
  ): Unsubscribe;
}
