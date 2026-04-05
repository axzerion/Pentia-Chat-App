export interface NotificationService {
  shouldSubscribeToRoomNotifications(roomId: string): Promise<boolean>;
  requestPermission(): Promise<boolean>;
  registerDevice(): Promise<string | null>;
}
