import { AppUser, SaveDeviceTokenInput } from '../../../shared/types';

// Describes the notification preference and device token operations.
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

  saveUserProfile(user: AppUser): Promise<void>;

  saveDeviceToken(userId: string, input: SaveDeviceTokenInput): Promise<void>;

  removeDeviceToken(userId: string, deviceId: string): Promise<void>;
}
