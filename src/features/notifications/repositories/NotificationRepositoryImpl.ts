import { Platform } from 'react-native';
import firestore, {
  FirebaseFirestoreTypes,
} from '@react-native-firebase/firestore';
import { AppUser, SaveDeviceTokenInput } from '../../../shared/types';
import { toErrorWithPrefix } from '../../../shared/utils/errors';
import { NotificationRepository } from './NotificationRepository';

interface FirestoreUserDocument {
  displayName: string;
  email?: string;
  avatarUrl?: string;
  createdAt?: FirebaseFirestoreTypes.FieldValue | string;
  updatedAt?: FirebaseFirestoreTypes.FieldValue | string;
  lastSeenAt?: FirebaseFirestoreTypes.FieldValue | string;
}

interface FirestoreRoomNotificationPreferenceDocument {
  userId: string;
  enabled: boolean;
  createdAt?: FirebaseFirestoreTypes.FieldValue | string;
  updatedAt?: FirebaseFirestoreTypes.FieldValue | string;
}

interface FirestoreDeviceDocument {
  userId: string;
  deviceId: string;
  token: string;
  platform: string;
  appVersion?: string;
  updatedAt?: FirebaseFirestoreTypes.FieldValue | string;
}

const USERS_COLLECTION = 'users';
const USER_DEVICES_SUBCOLLECTION = 'devices';
const CHAT_ROOMS_COLLECTION = 'chatRooms';
const ROOM_NOTIFICATION_PREFERENCES_SUBCOLLECTION = 'notificationPreferences';
const APP_VERSION =
  (require('../../../../package.json') as { version?: string }).version ??
  undefined;

// Implements Firestore-backed storage for notification preferences and device tokens.
export class NotificationRepositoryImpl implements NotificationRepository {
  private readonly db = firestore();

  async getRoomNotificationPreference(
    userId: string,
    roomId: string,
  ): Promise<boolean | null> {
    try {
      const snapshot = await this.getRoomNotificationPreferenceDocument(
        roomId,
        userId,
      ).get();

      if (!snapshot.exists()) {
        return null;
      }

      const enabled = snapshot.get('enabled');
      console.log('Loaded room notification preference.', {
        roomId,
        userId,
        exists: snapshot.exists(),
        enabled,
      });

      return typeof enabled === 'boolean' ? enabled : null;
    } catch (error) {
      throw toErrorWithPrefix(
        'Unable to load the room notification preference.',
        error,
      );
    }
  }

  async setRoomNotificationPreference(
    userId: string,
    roomId: string,
    enabled: boolean,
  ): Promise<void> {
    const serverTimestamp = firestore.FieldValue.serverTimestamp();

    try {
      await this.getRoomNotificationPreferenceDocument(roomId, userId).set(
        {
          userId,
          enabled,
          createdAt: serverTimestamp,
          updatedAt: serverTimestamp,
        } satisfies FirestoreRoomNotificationPreferenceDocument,
        { merge: true },
      );
      console.log('Saved room notification preference.', {
        roomId,
        userId,
        enabled,
      });
    } catch (error) {
      throw toErrorWithPrefix(
        'Unable to save the room notification preference.',
        error,
      );
    }
  }

  async saveUserProfile(user: AppUser): Promise<void> {
    const serverTimestamp = firestore.FieldValue.serverTimestamp();

    try {
      await this.getUserDocument(user.id).set(
        {
          displayName: user.displayName,
          email: user.email,
          avatarUrl: user.avatarUrl,
          createdAt: user.createdAt,
          updatedAt: serverTimestamp,
          lastSeenAt: serverTimestamp,
        } satisfies FirestoreUserDocument,
        { merge: true },
      );
    } catch (error) {
      throw toErrorWithPrefix(
        'Unable to persist the signed-in user profile.',
        error,
      );
    }
  }

  async saveDeviceToken(
    userId: string,
    input: SaveDeviceTokenInput,
  ): Promise<void> {
    const serverTimestamp = firestore.FieldValue.serverTimestamp();

    try {
      await this.getDeviceDocument(userId, input.deviceId).set(
        {
          userId,
          deviceId: input.deviceId,
          token: input.token,
          platform: Platform.OS,
          appVersion: input.appVersion ?? APP_VERSION,
          updatedAt: serverTimestamp,
        } satisfies FirestoreDeviceDocument,
        { merge: true },
      );
      console.log('Saved FCM token for device.', {
        userId,
        deviceId: input.deviceId,
        token: input.token,
        appVersion: input.appVersion ?? APP_VERSION,
      });
    } catch (error) {
      throw toErrorWithPrefix('Unable to save the device token.', error);
    }
  }

  async removeDeviceToken(userId: string, deviceId: string): Promise<void> {
    try {
      await this.getDeviceDocument(userId, deviceId).delete();
    } catch (error) {
      throw toErrorWithPrefix('Unable to remove the device token.', error);
    }
  }

  private getUserDocument(userId: string) {
    return this.db.collection(USERS_COLLECTION).doc(
      userId,
    ) as FirebaseFirestoreTypes.DocumentReference<FirestoreUserDocument>;
  }

  private getDeviceDocument(userId: string, deviceId: string) {
    return this.getUserDocument(userId)
      .collection(USER_DEVICES_SUBCOLLECTION)
      .doc(
        deviceId,
      ) as FirebaseFirestoreTypes.DocumentReference<FirestoreDeviceDocument>;
  }

  private getRoomNotificationPreferenceDocument(roomId: string, userId: string) {
    return this.db
      .collection(CHAT_ROOMS_COLLECTION)
      .doc(roomId)
      .collection(ROOM_NOTIFICATION_PREFERENCES_SUBCOLLECTION)
      .doc(
        userId,
      ) as FirebaseFirestoreTypes.DocumentReference<FirestoreRoomNotificationPreferenceDocument>;
  }
}

export const notificationRepository = new NotificationRepositoryImpl();
