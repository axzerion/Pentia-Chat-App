import React from 'react';
import { Alert, Button, StyleSheet, Text } from 'react-native';
import { ScreenContainer } from '../../../shared/components';
import { useAuth } from '../contexts/AuthContext';
import { useAppTheme } from '../../../shared/theme';

// Renders the login screen and forwards auth actions to the auth context.
export function LoginScreen(): React.JSX.Element {
  const { signInWithFacebook, signInWithGoogle } = useAuth();
  const { theme } = useAppTheme();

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
      <Text style={[styles.title, { color: theme.colors.text }]}>Login Screen</Text>
      <Button title="Login with Google" onPress={handleGoogleLogin} />
      <Button title="Login with Facebook" onPress={handleFacebookLogin} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: {
    marginBottom: 16,
  },
});
