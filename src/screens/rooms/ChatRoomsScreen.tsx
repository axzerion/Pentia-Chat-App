import React from 'react';
import { Button, Text } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenContainer } from '../../components/common';
import { RootStackParamList } from '../../types/navigation';
import { ROUTES } from '../../constants/routes';
import { useAuth } from '../../contexts/AuthContext';

type Props = NativeStackScreenProps<
  RootStackParamList,
  typeof ROUTES.ChatRooms
>;

export function ChatRoomsScreen(props: Props): React.JSX.Element {
  const { navigation } = props;
  const { signOut } = useAuth();

  const handleSignOut = async (): Promise<void> => {
    await signOut();
  };

  return (
    <ScreenContainer>
      <Text>Chat Rooms Screen</Text>

      <Button
        title="Open Room"
        onPress={() =>
          navigation.navigate(ROUTES.ChatRoom, { roomId: 'room-1' })
        }
      />

      <Button title="Sign Out" onPress={handleSignOut} />
    </ScreenContainer>
  );
}
