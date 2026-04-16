import { LinkingOptions } from '@react-navigation/native';
import { Linking } from 'react-native';
import { ROUTES } from '../../shared/constants';
import { RootStackParamList } from '../../shared/types';
import {
  getDeepLinkFromNotificationData,
  getMessagingModule,
} from '../../features/notifications';

// Defines how deep links are converted into navigation state.
export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['pentiachat://'],
  config: {
    screens: {
      [ROUTES.Splash]: 'splash',
      [ROUTES.Login]: 'login',
      [ROUTES.ChatRooms]: 'rooms',
      [ROUTES.ChatRoom]: {
        path: 'room/:roomId',
        parse: {
          messageId: value => value,
          roomId: value => value,
        },
      },
    },
  },
  async getInitialURL() {
    const initialUrl = await Linking.getInitialURL();

    if (initialUrl) {
      return initialUrl;
    }

    const messaging = getMessagingModule();

    if (!messaging) {
      return null;
    }

    const initialNotification = await messaging().getInitialNotification();

    return getDeepLinkFromNotificationData(initialNotification?.data);
  },
  subscribe(listener) {
    const linkingSubscription = Linking.addEventListener('url', ({ url }) => {
      listener(url);
    });
    const messaging = getMessagingModule();
    const unsubscribeNotificationOpen = messaging
      ? messaging().onNotificationOpenedApp(remoteMessage => {
          const url = getDeepLinkFromNotificationData(remoteMessage.data);

          if (url) {
            listener(url);
          }
        })
      : () => {};

    return () => {
      linkingSubscription.remove();
      unsubscribeNotificationOpen();
    };
  },
};
