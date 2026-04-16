import AsyncStorage from '@react-native-async-storage/async-storage';
import { FirebaseMessagingTypes } from '@react-native-firebase/messaging';
import React, {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Alert, Linking } from 'react-native';
import { NotificationBanner } from '../components/NotificationBanner';
import { useAuth } from '../../auth';
import { warnWithError } from '../../../shared/utils/errors';
import { notificationRepository } from '../repositories/NotificationRepositoryImpl';
import { fcmNotificationService } from '../services/FcmNotificationService';
import { getDeepLinkFromNotificationData } from '../services/NotificationRouting';

interface NotificationContextValue {
  shouldPromptForRoomNotifications(roomId: string): Promise<boolean>;
  setRoomNotificationsEnabled(roomId: string, enabled: boolean): Promise<void>;
  setActiveRoom(roomId: string | null): void;
}

interface ForegroundBannerState {
  body: string;
  title: string;
  url: string;
}

const NotificationContext = createContext<NotificationContextValue | undefined>(
  undefined,
);

// Exposes notification preferences and active-room tracking to the app.
export function NotificationProvider({
  children,
}: PropsWithChildren): React.JSX.Element {
  const { user } = useAuth();
  const activeRoomIdRef = useRef<string | null>(null);
  const dismissedRoomPromptIdsRef = useRef<Set<string>>(new Set());
  const activeDeviceRegistrationRef = useRef<{
    deviceId: string;
    userId: string;
  } | null>(null);
  const bannerDismissTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const [foregroundBanner, setForegroundBanner] =
    useState<ForegroundBannerState | null>(null);

  const dismissForegroundBanner = useCallback((): void => {
    if (bannerDismissTimeoutRef.current) {
      clearTimeout(bannerDismissTimeoutRef.current);
      bannerDismissTimeoutRef.current = null;
    }

    setForegroundBanner(null);
  }, []);

  const showForegroundBanner = useCallback(
    (banner: ForegroundBannerState): void => {
      if (bannerDismissTimeoutRef.current) {
        clearTimeout(bannerDismissTimeoutRef.current);
      }

      setForegroundBanner(banner);
      bannerDismissTimeoutRef.current = setTimeout(() => {
        setForegroundBanner(null);
        bannerDismissTimeoutRef.current = null;
      }, 4000);
    },
    [],
  );

  const getOrCreateDeviceId = useCallback(async (): Promise<string> => {
    const storageKey = 'notifications.installationId';
    const existingDeviceId = await AsyncStorage.getItem(storageKey);

    if (existingDeviceId) {
      return existingDeviceId;
    }

    const nextDeviceId = `device-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 10)}`;

    await AsyncStorage.setItem(storageKey, nextDeviceId);

    return nextDeviceId;
  }, []);

  const registerCurrentDevice = useCallback(
    async (options?: { requestPermission?: boolean }): Promise<boolean> => {
      // Persists the current device token only after permission and token checks succeed.
      if (!user) {
        console.log('[notifications] token registration skipped because user is missing');
        return false;
      }

      const shouldRequestPermission = options?.requestPermission ?? false;
      console.log('[notifications] token registration started', {
        userId: user.id,
        requestPermission: shouldRequestPermission,
      });
      const hasPermission = shouldRequestPermission
        ? await fcmNotificationService.requestPermission()
        : await fcmNotificationService.hasPermission();

      if (!hasPermission) {
        console.log('[notifications] token registration stopped because permission is unavailable', {
          userId: user.id,
          requestPermission: shouldRequestPermission,
        });
        return false;
      }

      const token = await fcmNotificationService.getToken();
      console.log('[notifications] token retrieval completed', {
        userId: user.id,
        hasToken: Boolean(token),
      });

      if (!token) {
        console.log('[notifications] token registration stopped because no FCM token was returned', {
          userId: user.id,
        });
        return false;
      }

      const deviceId = await getOrCreateDeviceId();
      console.log('[notifications] persisting token for device', {
        userId: user.id,
        deviceId,
      });

      await notificationRepository.saveDeviceToken(user.id, {
        deviceId,
        token,
      });
      activeDeviceRegistrationRef.current = {
        deviceId,
        userId: user.id,
      };

      return true;
    },
    [getOrCreateDeviceId, user],
  );

  const handleForegroundMessage = useCallback(
    (message: FirebaseMessagingTypes.RemoteMessage): void => {
      // Skips banners for the current sender and active room to avoid duplicate noise.
      if (!user || message.data?.senderId === user.id) {
        return;
      }

      const roomId =
        typeof message.data?.roomId === 'string' ? message.data.roomId : null;

      if (roomId && activeRoomIdRef.current === roomId) {
        return;
      }

      const url = getDeepLinkFromNotificationData(message.data);

      if (!url) {
        return;
      }

      const titleFromData =
        typeof message.data?.title === 'string' ? message.data.title : undefined;
      const bodyFromData =
        typeof message.data?.body === 'string' ? message.data.body : undefined;
      const title = message.notification?.title ?? titleFromData ?? 'New chat message';
      const body =
        message.notification?.body ??
        bodyFromData ??
        'Open the chat room to view it.';

      showForegroundBanner({
        body,
        title,
        url,
      });
    },
    [showForegroundBanner, user],
  );

  const setActiveRoom = useCallback((roomId: string | null): void => {
    activeRoomIdRef.current = roomId;
  }, []);

  const shouldPromptForRoomNotifications = useCallback(
    async (roomId: string): Promise<boolean> => {
      if (!user) {
        console.log('[notifications] room prompt check skipped because user is missing', {
          roomId,
        });
        return false;
      }

      const preference = await notificationRepository.getRoomNotificationPreference(
        user.id,
        roomId,
      );
      const alreadyDismissedThisSession =
        dismissedRoomPromptIdsRef.current.has(roomId);
      console.log('[notifications] room prompt state loaded', {
        roomId,
        userId: user.id,
        alreadyEnabled: preference === true,
        alreadyPrompted: preference !== null || alreadyDismissedThisSession,
        alreadyDismissedThisSession,
        storedPreference: preference,
      });

      return preference !== true && !alreadyDismissedThisSession;
    },
    [user],
  );

  const setRoomNotificationsEnabled = useCallback(
    async (roomId: string, enabled: boolean): Promise<void> => {
      if (!user) {
        throw new Error('You must be signed in to update notification settings.');
      }

      console.log('[notifications] saving room notification preference', {
        roomId,
        userId: user.id,
        enabled,
      });
      dismissedRoomPromptIdsRef.current.add(roomId);
      await notificationRepository.setRoomNotificationPreference(
        user.id,
        roomId,
        enabled,
      );

      if (enabled) {
        const isRegistered = await registerCurrentDevice({
          requestPermission: true,
        });
        console.log('[notifications] room notification opt-in token registration finished', {
          roomId,
          userId: user.id,
          isRegistered,
        });

        if (!isRegistered) {
          Alert.alert(
            'Notifications are enabled for the room',
            'Android notification permission or the FCM token is still unavailable on this device, so pushes may not arrive until that is fixed.',
          );
        }
      }
    },
    [registerCurrentDevice, user],
  );

  useEffect(() => {
    const currentRegistration = activeDeviceRegistrationRef.current;

    if (user || !currentRegistration) {
      return;
    }

    activeDeviceRegistrationRef.current = null;
    dismissForegroundBanner();
    notificationRepository
      .removeDeviceToken(
        currentRegistration.userId,
        currentRegistration.deviceId,
      )
      .catch(error => {
        warnWithError('Unable to remove the saved device token.', error);
      });
  }, [dismissForegroundBanner, user]);

  useEffect(() => {
    dismissedRoomPromptIdsRef.current.clear();
  }, [user?.id]);

  useEffect(() => {
    if (!user) {
      return undefined;
    }

    let isActive = true;
    const unsubscribeTokenRefresh =
      fcmNotificationService.subscribeToTokenRefresh(nextToken => {
        console.log('[notifications] token refresh received', {
          userId: user.id,
          hasToken: Boolean(nextToken),
        });
        getOrCreateDeviceId()
          .then(deviceId =>
            notificationRepository.saveDeviceToken(user.id, {
              deviceId,
              token: nextToken,
            }),
          )
          .catch(error => {
            warnWithError('Unable to persist refreshed FCM token.', error);
          });
      });
    const unsubscribeForegroundMessages =
      fcmNotificationService.subscribeToForegroundMessages(handleForegroundMessage);

    registerCurrentDevice({
      requestPermission: false,
    }).catch(error => {
      if (!isActive) {
        return;
      }

      warnWithError(
        'Unable to initialize push notification registration for this user.',
        error,
      );
    });

    return () => {
      isActive = false;
      unsubscribeTokenRefresh();
      unsubscribeForegroundMessages();
    };
  }, [getOrCreateDeviceId, handleForegroundMessage, registerCurrentDevice, user]);

  useEffect(() => {
    return () => {
      if (bannerDismissTimeoutRef.current) {
        clearTimeout(bannerDismissTimeoutRef.current);
      }
    };
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        setActiveRoom,
        shouldPromptForRoomNotifications,
        setRoomNotificationsEnabled,
      }}
    >
      {children}
      {foregroundBanner ? (
        <NotificationBanner
          body={foregroundBanner.body}
          title={foregroundBanner.title}
          onDismiss={dismissForegroundBanner}
          onPress={() => {
            dismissForegroundBanner();
            Linking.openURL(foregroundBanner.url).catch(error => {
              warnWithError('Unable to open the notification deep link.', error);
            });
          }}
        />
      ) : null}
    </NotificationContext.Provider>
  );
}

export function useNotifications(): NotificationContextValue {
  const context = useContext(NotificationContext);

  if (context === undefined) {
    throw new Error(
      'useNotifications must be used within a NotificationProvider',
    );
  }

  return context;
}
