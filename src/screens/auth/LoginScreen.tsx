import React from 'react';
import { Button } from 'react-native';
import { Text } from 'react-native';
import { ScreenContainer } from '../../components/common';
import { useAuth } from '../../contexts/AuthContext';

export function LoginScreen(): React.JSX.Element {
  const { signInWithGoogle } = useAuth();

  const handleLogin = async (): Promise<void> => {
    await signInWithGoogle();
  };

  return (
    <ScreenContainer>
      <Text>Login Screen</Text>
      <Button title="Login with Google" onPress={handleLogin} />
    </ScreenContainer>
  );
}
