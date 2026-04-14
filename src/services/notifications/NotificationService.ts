import { Unsubscribe } from '../../types';

export interface NotificationService {
  hasPermission(): Promise<boolean>;
  requestPermission(): Promise<boolean>;
  getToken(): Promise<string | null>;
  subscribeToTokenRefresh(listener: (token: string) => void): Unsubscribe;
  subscribeToForegroundMessages(): Unsubscribe;
}
