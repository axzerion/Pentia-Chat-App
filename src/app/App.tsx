import React from 'react';
import { StatusBar } from 'react-native';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { RootNavigator } from '../navigation';
import { AppProviders } from './AppProviders';
import { AuthProvider } from '../contexts/AuthContext';
import { ChatProvider } from '../contexts/ChatContext';
import { NotificationProvider } from '../contexts/NotificationContext';
import { ThemeProvider, useAppTheme } from '../contexts/ThemeContext';
import { linking } from '../navigation/linking';
import { AppTheme } from '../theme';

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

function AppContent(): React.JSX.Element {
  const { theme } = useAppTheme();

  return (
    <>
      <StatusBar
        barStyle={theme.mode === 'dark' ? 'light-content' : 'dark-content'}
        backgroundColor={theme.colors.background}
      />
      <AuthProvider>
        <ChatProvider>
          <NotificationProvider>
            <NavigationContainer
              linking={linking}
              theme={getNavigationTheme(theme)}
            >
              <RootNavigator />
            </NavigationContainer>
          </NotificationProvider>
        </ChatProvider>
      </AuthProvider>
    </>
  );
}

function App(): React.JSX.Element {
  return (
    <AppProviders>
      <ThemeProvider>
        <AppContent />
      </ThemeProvider>
    </AppProviders>
  );
}

export default App;
