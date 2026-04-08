import React from 'react';
import { Button } from 'react-native';
import { Text } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenContainer } from '../../components/common';
import { RootStackParamList } from '../../types';
import { authRepository } from '../../repositories/AuthRepositoryImpl';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

export function LoginScreen(props: Props): React.JSX.Element {
  const { navigation } = props;

  const handleLogin = async () => {
    await authRepository.signInWithGoogle();
    navigation.replace('ChatRooms');
  };

  return (
    <ScreenContainer>
      <Text>Login Screen</Text>
      <Button title="Login with Google" onPress={handleLogin} />
    </ScreenContainer>
  );
}
