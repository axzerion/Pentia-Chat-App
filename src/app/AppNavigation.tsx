import React from 'react';
import { StatusBar } from 'react-native';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import { linking, RootNavigator } from './navigation';
import { AppTheme, useAppTheme } from '../shared/theme';

function getNavigationTheme(theme: AppTheme) {
  const baseTheme = theme.mode === 'dark' ? DarkTheme : DefaultTheme;

  return {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      background: theme.colors.background,
      card: theme.colors.surface,
      border: theme.colors.border,
      primary: theme.colors.primary,
      text: theme.colors.text,
    },
  };
}

// Hosts the navigation container and theme-aware navigation config.
export function AppNavigation(): React.JSX.Element {
  const { theme } = useAppTheme();

  return (
    <>
      <StatusBar
        barStyle={theme.mode === 'dark' ? 'light-content' : 'dark-content'}
        backgroundColor={theme.colors.background}
      />
      <NavigationContainer linking={linking} theme={getNavigationTheme(theme)}>
        <RootNavigator />
      </NavigationContainer>
    </>
  );
}
