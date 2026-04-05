import React from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { RootNavigator } from '../navigation/RootNavigator';
import { AppProviders } from './AppProviders';
import { colors } from '../theme';

function App(): React.JSX.Element {
  return (
    <AppProviders>
      <StatusBar
        barStyle="dark-content"
        backgroundColor={colors.background}
      />
      <NavigationContainer>
        <RootNavigator />
      </NavigationContainer>
    </AppProviders>
  );
}

export default App;
