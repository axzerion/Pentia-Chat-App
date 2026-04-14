import { LinkingOptions } from '@react-navigation/native';
import { Linking } from 'react-native';
import { ROUTES } from '../constants';
import { RootStackParamList } from '../types';

export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['pentiachat://'],
  config: {
    screens: {
      [ROUTES.Splash]: 'splash',
      [ROUTES.Login]: 'login',
      [ROUTES.ChatRooms]: 'rooms',
      [ROUTES.ChatRoom]: 'room/:roomId',
    },
  },
  async getInitialURL() {
    return Linking.getInitialURL();
  },
  subscribe(listener) {
    const linkingSubscription = Linking.addEventListener('url', ({ url }) => {
      listener(url);
    });

    return () => {
      linkingSubscription.remove();
    };
  },
};
