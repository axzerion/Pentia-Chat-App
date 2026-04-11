import React from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { RootNavigator } from '../navigation';
import { AppProviders } from './AppProviders';
import { AuthProvider } from '../contexts/AuthContext';
import { ChatProvider } from '../contexts/ChatContext';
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
          <NavigationContainer>
            <RootNavigator />
          </NavigationContainer>
        </ChatProvider>
      </AuthProvider>
    </AppProviders>
  );
}

export default App;
