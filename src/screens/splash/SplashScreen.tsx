import React, { useEffect } from 'react';
import { Text } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenContainer } from '../../components/common';
import { authRepository } from '../../repositories/AuthRepositoryImpl';
import { RootStackParamList } from '../../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

export function SplashScreen(props: Props): React.JSX.Element {
  const { navigation } = props;

  useEffect(() => {
    const checkAuth = async () => {
      const user = await authRepository.getCurrentUser();

      if (user) {
        navigation.replace('ChatRooms');
      } else {
        navigation.replace('Login');
      }
    };

    const timeout = setTimeout(() => {
      void checkAuth();
    }, 1000);

    return () => clearTimeout(timeout);
  }, [navigation]);

  return (
    <ScreenContainer>
      <Text>Splash Screen</Text>
    </ScreenContainer>
  );
}
