import React from 'react';
import { Text } from 'react-native';
import { ScreenContainer } from '../../../shared/components';
import { useAppTheme } from '../../../shared/theme';

export function SplashScreen(): React.JSX.Element {
  const { theme } = useAppTheme();

  return (
    <ScreenContainer>
      <Text style={{ color: theme.colors.text }}>Splash Screen</Text>
    </ScreenContainer>
  );
}
