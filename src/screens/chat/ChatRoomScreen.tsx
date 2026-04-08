import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  ListRenderItem,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ChatMessage, ChatRoom } from '../../models';
import { chatRepository } from '../../repositories/ChatRepositoryImpl';
import { colors, spacing } from '../../theme';
import { RootStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<RootStackParamList, 'ChatRoom'>;

function formatMessageDate(value: string): string {
  return new Date(value).toLocaleString(undefined, {
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    month: 'short',
  });
}

function getAvatarFallback(displayName: string): string {
  return displayName.trim().charAt(0).toUpperCase() || '?';
}

export function ChatRoomScreen({ route }: Props): React.JSX.Element {
  const { roomId } = route.params;
  const [room, setRoom] = useState<ChatRoom | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [inputText, setInputText] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;

    const loadRoomData = async (): Promise<void> => {
      setIsLoading(true);

      try {
        const [openedRoom, recentMessagesPage] = await Promise.all([
          chatRepository.openRoom(roomId),
          chatRepository.getRecentMessages(roomId, 50),
        ]);

        if (!isMounted) {
          return;
        }

        if (openedRoom === null) {
          setRoom(null);
          setMessages([]);
          setErrorMessage('Chat room not found.');
          return;
        }

        setRoom(openedRoom);
        setMessages(recentMessagesPage.messages);
        setErrorMessage(null);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setErrorMessage(
          error instanceof Error
            ? error.message
            : 'Unable to load this chat room right now.',
        );
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadRoomData();

    const unsubscribe = chatRepository.subscribeToRoomMessages(
      roomId,
      nextMessages => {
        if (!isMounted) {
          return;
        }

        setMessages(nextMessages);
      },
    );

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [roomId]);

  const handleSendMessage = async (): Promise<void> => {
    const trimmedText = inputText.trim();

    if (trimmedText.length === 0 || isSending) {
      return;
    }

    try {
      setIsSending(true);

      await chatRepository.sendTextMessage({
        roomId,
        text: trimmedText,
      });

      setInputText('');
    } catch (error) {
      Alert.alert(
        'Unable to send message',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setIsSending(false);
    }
  };

  const isSendDisabled = inputText.trim().length === 0 || isSending;

  const renderMessage: ListRenderItem<ChatMessage> = ({ item }) => {
    return (
      <View style={styles.messageCard}>
        {item.sender.avatarUrl ? (
          <Image
            source={{ uri: item.sender.avatarUrl }}
            style={styles.avatar}
          />
        ) : (
          <View style={[styles.avatar, styles.avatarFallback]}>
            <Text style={styles.avatarFallbackText}>
              {getAvatarFallback(item.sender.displayName)}
            </Text>
          </View>
        )}

        <View style={styles.messageContent}>
          <View style={styles.messageHeader}>
            <Text style={styles.senderName}>{item.sender.displayName}</Text>
            <Text style={styles.messageDate}>
              {formatMessageDate(item.createdAt)}
            </Text>
          </View>
          <Text style={styles.messageText}>{item.text ?? ''}</Text>
        </View>
      </View>
    );
  };

  if (isLoading) {
    return (
      <View style={styles.centeredContainer}>
        <ActivityIndicator size="large" />
        <Text style={styles.statusText}>Loading chat room...</Text>
      </View>
    );
  }

  if (errorMessage !== null) {
    return (
      <View style={styles.centeredContainer}>
        <Text style={styles.statusTitle}>Unable to open chat</Text>
        <Text style={styles.statusText}>{errorMessage}</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
    >
      <View style={styles.header}>
        <Text style={styles.roomName}>{room?.name ?? 'Chat Room'}</Text>
        {room?.description ? (
          <Text style={styles.roomDescription}>{room.description}</Text>
        ) : null}
      </View>

      <FlatList
        contentContainerStyle={
          messages.length === 0 ? styles.emptyListContent : styles.listContent
        }
        data={messages}
        keyExtractor={item => item.id}
        renderItem={renderMessage}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.statusTitle}>No messages yet</Text>
            <Text style={styles.statusText}>
              This room does not have any messages to show.
            </Text>
          </View>
        }
      />

      <View style={styles.composerContainer}>
        <TextInput
          value={inputText}
          onChangeText={setInputText}
          placeholder="Write a message..."
          placeholderTextColor="#9CA3AF"
          style={styles.input}
          multiline
          editable={!isSending}
        />

        <Pressable
          accessibilityRole="button"
          onPress={() => void handleSendMessage()}
          disabled={isSendDisabled}
          style={({ pressed }) => [
            styles.sendButton,
            isSendDisabled ? styles.sendButtonDisabled : null,
            pressed && !isSendDisabled ? styles.sendButtonPressed : null,
          ]}
        >
          <Text style={styles.sendButtonText}>
            {isSending ? 'Sending...' : 'Send'}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    flex: 1,
  },
  header: {
    borderBottomColor: '#E5E7EB',
    borderBottomWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: 16,
  },
  roomName: {
    color: '#111827',
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  roomDescription: {
    color: '#6B7280',
    fontSize: 14,
    lineHeight: 20,
  },
  listContent: {
    padding: spacing.lg,
  },
  emptyListContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  separator: {
    height: 12,
  },
  messageCard: {
    alignItems: 'flex-start',
    backgroundColor: '#F9FAFB',
    borderColor: '#E5E7EB',
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    padding: 16,
  },
  avatar: {
    backgroundColor: '#E5E7EB',
    borderRadius: 22,
    height: 44,
    marginRight: 12,
    width: 44,
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarFallbackText: {
    color: '#374151',
    fontSize: 16,
    fontWeight: '700',
  },
  messageContent: {
    flex: 1,
  },
  messageHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  senderName: {
    color: '#111827',
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    marginRight: 12,
  },
  messageDate: {
    color: '#6B7280',
    fontSize: 12,
  },
  messageText: {
    color: '#1F2937',
    fontSize: 15,
    lineHeight: 22,
  },
  composerContainer: {
    alignItems: 'flex-end',
    backgroundColor: '#FFFFFF',
    borderTopColor: '#E5E7EB',
    borderTopWidth: 1,
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderColor: '#D1D5DB',
    borderRadius: 14,
    borderWidth: 1,
    color: '#111827',
    flex: 1,
    fontSize: 15,
    marginRight: 12,
    maxHeight: 120,
    minHeight: 44,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 12,
  },
  sendButton: {
    alignItems: 'center',
    backgroundColor: '#2563EB',
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 16,
  },
  sendButtonDisabled: {
    backgroundColor: '#93C5FD',
  },
  sendButtonPressed: {
    opacity: 0.85,
  },
  sendButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  centeredContainer: {
    alignItems: 'center',
    backgroundColor: colors.background,
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  statusTitle: {
    color: '#111827',
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  statusText: {
    color: '#6B7280',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  emptyState: {
    alignItems: 'center',
  },
});
