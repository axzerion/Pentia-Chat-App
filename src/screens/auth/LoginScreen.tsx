import React from 'react';
import { Alert, Button, Text } from 'react-native';
import { ScreenContainer } from '../../components/common';
import { useAuth } from '../../contexts/AuthContext';

export function LoginScreen(): React.JSX.Element {
  const { signInWithFacebook, signInWithGoogle } = useAuth();

  const handleGoogleLogin = async (): Promise<void> => {
    try {
      await signInWithGoogle();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to sign in with Google.';

      Alert.alert('Login failed', message);
    }
  };

  const handleFacebookLogin = async (): Promise<void> => {
    try {
      await signInWithFacebook();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to sign in with Facebook.';

      Alert.alert('Login failed', message);
    }
  };

  return (
    <ScreenContainer>
      <Text>Login Screen</Text>
      <Button title="Login with Google" onPress={handleGoogleLogin} />
      <Button title="Login with Facebook" onPress={handleFacebookLogin} />
    </ScreenContainer>
  );
}
