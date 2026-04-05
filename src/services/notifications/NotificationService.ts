export interface NotificationService {
  requestPermission(): Promise<boolean>;
  registerDevice(): Promise<string | null>;
}
