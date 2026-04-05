import React from 'react';
import { Text } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenContainer } from '../../components/common';
import { RootStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<RootStackParamList, 'ChatRooms'>;

export function ChatRoomsScreen(props: Props): React.JSX.Element {
  void props;

  return (
    <ScreenContainer>
      <Text>Chat Rooms Screen</Text>
    </ScreenContainer>
  );
}
