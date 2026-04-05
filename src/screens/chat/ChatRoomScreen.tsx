import React from 'react';
import { Text } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenContainer } from '../../components/common';
import { RootStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<RootStackParamList, 'ChatRoom'>;

export function ChatRoomScreen({ route }: Props): React.JSX.Element {
  const { roomId } = route.params;

  return (
    <ScreenContainer>
      <Text>{`Chat Room Screen (${roomId})`}</Text>
    </ScreenContainer>
  );
}
