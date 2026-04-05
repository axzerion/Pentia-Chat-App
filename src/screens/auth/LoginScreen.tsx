import React from 'react';
import { Text } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenContainer } from '../../components/common';
import { RootStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

export function LoginScreen(props: Props): React.JSX.Element {
  void props;

  return (
    <ScreenContainer>
      <Text>Login Screen</Text>
    </ScreenContainer>
  );
}
