import { Unsubscribe } from '../../types';
import { NotificationService } from './NotificationService';

export class FcmNotificationService implements NotificationService {
  async hasPermission(): Promise<boolean> {
    return false;
  }

  async requestPermission(): Promise<boolean> {
    return false;
  }

  async getToken(): Promise<string | null> {
    return null;
  }

  subscribeToTokenRefresh(_listener: (token: string) => void): Unsubscribe {
    return () => {};
  }

  subscribeToForegroundMessages(): Unsubscribe {
    return () => {};
  }
}

export const fcmNotificationService = new FcmNotificationService();
