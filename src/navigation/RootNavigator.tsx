import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SplashScreen } from '../screens/splash';
import { LoginScreen } from '../screens/auth';
import { ChatRoomsScreen } from '../screens/rooms';
import { ChatRoomScreen } from '../screens/chat';
import { RootStackParamList } from '../types';
import { ROUTES } from '../constants';
import { useAuth } from '../contexts/AuthContext';
import { useAppTheme } from '../contexts/ThemeContext';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator(): React.JSX.Element {
  const { user, isLoading } = useAuth();
  const { theme } = useAppTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        headerStyle: {
          backgroundColor: theme.colors.surface,
        },
        headerTintColor: theme.colors.text,
        headerTitleStyle: {
          color: theme.colors.text,
        },
        contentStyle: {
          backgroundColor: theme.colors.background,
        },
      }}
    >
      {isLoading ? (
        <Stack.Screen name={ROUTES.Splash} component={SplashScreen} />
      ) : user ? (
        <>
          <Stack.Screen name={ROUTES.ChatRooms} component={ChatRoomsScreen} />
          <Stack.Screen
            name={ROUTES.ChatRoom}
            component={ChatRoomScreen}
            options={{
              headerShown: true,
              title: 'Chat Room',
            }}
          />
        </>
      ) : (
        <Stack.Screen name={ROUTES.Login} component={LoginScreen} />
      )}
    </Stack.Navigator>
  );
}
