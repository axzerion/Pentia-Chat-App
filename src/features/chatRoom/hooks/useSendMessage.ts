import { useCallback } from 'react';
import { Alert } from 'react-native';
import { useChat } from '../contexts/ChatContext';

interface UseSendMessageParams {
  inputText: string;
  isSending: boolean;
  onAfterSend(): Promise<void>;
  onInputTextChange(nextValue: string): void;
  roomId: string;
  setIsSending(nextValue: boolean): void;
  userId?: string;
}

// Handles text message submission state for a chat room.
export function useSendMessage({
  inputText,
  isSending,
  onAfterSend,
  onInputTextChange,
  roomId,
  setIsSending,
  userId,
}: UseSendMessageParams) {
  const { sendMessage } = useChat();

  const handleSendMessage = useCallback(async (): Promise<void> => {
    const trimmedText = inputText.trim();

    if (trimmedText.length === 0 || isSending) {
      return;
    }

    try {
      console.log('[notifications] send button pressed', {
        roomId,
        userId: userId ?? null,
        messageType: 'text',
      });
      setIsSending(true);

      await sendMessage({
        roomId,
        text: trimmedText,
      });
      console.log('[notifications] message write success', {
        roomId,
        userId: userId ?? null,
        messageType: 'text',
      });

      onInputTextChange('');

      await onAfterSend();
    } catch (error) {
      Alert.alert(
        'Unable to send message',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setIsSending(false);
    }
  }, [
    inputText,
    isSending,
    onAfterSend,
    onInputTextChange,
    roomId,
    sendMessage,
    setIsSending,
    userId,
  ]);

  return {
    handleSendMessage,
  };
}
