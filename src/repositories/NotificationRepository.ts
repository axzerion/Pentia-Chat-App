export interface NotificationRepository {
  getRoomNotificationPreference(
    userId: string,
    roomId: string,
  ): Promise<boolean | null>;

  setRoomNotificationPreference(
    userId: string,
    roomId: string,
    enabled: boolean,
  ): Promise<void>;

  saveDeviceToken(userId: string, token: string): Promise<void>;

  removeDeviceToken(userId: string, token: string): Promise<void>;
}
