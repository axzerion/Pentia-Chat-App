import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SplashScreen } from '../../features/splash';
import { LoginScreen } from '../../features/auth';
import { ChatRoomsScreen } from '../../features/chatRooms';
import { ChatRoomScreen } from '../../features/chatRoom';
import { RootStackParamList } from '../../shared/types';
import { ROUTES } from '../../shared/constants';
import { useAuth } from '../../features/auth';
import { useAppTheme } from '../../shared/theme';

const Stack = createNativeStackNavigator<RootStackParamList>();

// Declares the root stack and top-level screen configuration.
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
