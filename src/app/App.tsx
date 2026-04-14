import React from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { RootNavigator } from '../navigation';
import { AppProviders } from './AppProviders';
import { AuthProvider } from '../contexts/AuthContext';
import { ChatProvider } from '../contexts/ChatContext';
import { NotificationProvider } from '../contexts/NotificationContext';
import { linking } from '../navigation/linking';
import { colors } from '../theme';

function App(): React.JSX.Element {
  return (
    <AppProviders>
      <StatusBar
        barStyle="dark-content"
        backgroundColor={colors.background}
      />
      <AuthProvider>
        <ChatProvider>
          <NotificationProvider>
            <NavigationContainer linking={linking}>
              <RootNavigator />
            </NavigationContainer>
          </NotificationProvider>
        </ChatProvider>
      </AuthProvider>
    </AppProviders>
  );
}

export default App;
