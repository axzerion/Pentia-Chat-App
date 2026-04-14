import { NotificationRepository } from './NotificationRepository';

export class NotificationRepositoryImpl implements NotificationRepository {
  async getRoomNotificationPreference(
    _userId: string,
    _roomId: string,
  ): Promise<boolean | null> {
    return false;
  }

  async setRoomNotificationPreference(
    _userId: string,
    _roomId: string,
    _enabled: boolean,
  ): Promise<void> {
  }

  async saveDeviceToken(_userId: string, _token: string): Promise<void> {
  }

  async removeDeviceToken(_userId: string, _token: string): Promise<void> {
  }
}

export const notificationRepository = new NotificationRepositoryImpl();
