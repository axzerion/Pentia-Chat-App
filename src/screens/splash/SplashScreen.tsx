import React from 'react';
import { Text } from 'react-native';
import { ScreenContainer } from '../../components/common';
import { useAppTheme } from '../../contexts/ThemeContext';
export function SplashScreen(): React.JSX.Element {
  const { theme } = useAppTheme();

  return (
    <ScreenContainer>
      <Text style={{ color: theme.colors.text }}>Splash Screen</Text>
    </ScreenContainer>
  );
}
