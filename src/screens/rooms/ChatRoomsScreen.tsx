import React from 'react';
import { Button, Text } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenContainer } from '../../components/common';
import { RootStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<RootStackParamList, 'ChatRooms'>;

export function ChatRoomsScreen(props: Props): React.JSX.Element {
  const { navigation } = props;

  return (
    <ScreenContainer>
      <Text>Chat Rooms Screen</Text>
      <Button
        title="Open Room"
        onPress={() => navigation.navigate('ChatRoom', { roomId: 'room-1' })}
      />
    </ScreenContainer>
  );
}
