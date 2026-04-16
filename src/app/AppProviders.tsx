import React, { PropsWithChildren } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../features/auth';
import { ChatProvider } from '../features/chatRoom';
import { NotificationProvider } from '../features/notifications';
import { ThemeProvider } from '../shared/theme';

// Groups the global providers used across the app.
export function AppProviders({
  children,
}: PropsWithChildren): React.JSX.Element {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <ChatProvider>
            <NotificationProvider>{children}</NotificationProvider>
          </ChatProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
