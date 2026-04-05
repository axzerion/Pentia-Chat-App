import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SplashScreen } from '../screens/splash';
import { LoginScreen } from '../screens/auth';
import { ChatRoomsScreen } from '../screens/rooms';
import { ChatRoomScreen } from '../screens/chat';
import { RootStackParamList } from '../types/navigation';
import { ROUTES } from '../constants/routes';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator(): React.JSX.Element {
  return (
    <Stack.Navigator
      initialRouteName={ROUTES.Splash}
      screenOptions={{
        headerShown: false,
      }}>
      <Stack.Screen name={ROUTES.Splash} component={SplashScreen} />
      <Stack.Screen name={ROUTES.Login} component={LoginScreen} />
      <Stack.Screen name={ROUTES.ChatRooms} component={ChatRoomsScreen} />
      <Stack.Screen name={ROUTES.ChatRoom} component={ChatRoomScreen} />
    </Stack.Navigator>
  );
}
