import { useCallback } from 'react';
import { Alert } from 'react-native';
import { Asset } from 'react-native-image-picker';
import { useChat } from '../contexts/ChatContext';

interface UseSendImageParams {
  isSending: boolean;
  onAfterSend(): Promise<void>;
  roomId: string;
  setIsSending(nextValue: boolean): void;
  userId?: string;
}

// Handles image picking state and sending image messages for a room.
export function useSendImage({
  isSending,
  onAfterSend,
  roomId,
  setIsSending,
  userId,
}: UseSendImageParams) {
  const { sendImageMessage } = useChat();

  const handleSendImage = useCallback(
    async (asset: Asset | null): Promise<void> => {
      if (!asset?.uri || isSending) {
        return;
      }

      try {
        console.log('[notifications] send button pressed', {
          roomId,
          userId: userId ?? null,
          messageType: 'image',
        });
        setIsSending(true);

        await sendImageMessage({
          roomId,
          imageUri: asset.uri,
        });
        console.log('[notifications] message write success', {
          roomId,
          userId: userId ?? null,
          messageType: 'image',
        });

        await onAfterSend();
      } catch (error) {
        Alert.alert(
          'Unable to send image',
          error instanceof Error ? error.message : 'Please try again.',
        );
      } finally {
        setIsSending(false);
      }
    },
    [isSending, onAfterSend, roomId, sendImageMessage, setIsSending, userId],
  );

  return {
    handleSendImage,
  };
}
