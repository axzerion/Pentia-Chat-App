import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  ListRenderItem,
  Modal,
  PermissionsAndroid,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Asset,
  CameraOptions,
  ImageLibraryOptions,
  launchCamera,
  launchImageLibrary,
} from 'react-native-image-picker';
import { useAuth } from '../../contexts/AuthContext';
import { useChat } from '../../contexts/ChatContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { useAppTheme } from '../../contexts/ThemeContext';
import { ChatMessage, ChatRoom } from '../../models';
import { AppTheme, spacing } from '../../theme';
import { RootStackParamList } from '../../types';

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

function mergeMessages(
  existingMessages: ChatMessage[],
  incomingMessages: ChatMessage[],
): ChatMessage[] {
  const messagesById = new Map<string, ChatMessage>();

  [...existingMessages, ...incomingMessages].forEach(message => {
    messagesById.set(message.id, message);
  });

  return Array.from(messagesById.values()).sort((leftMessage, rightMessage) => {
    return (
      new Date(rightMessage.createdAt).getTime() -
      new Date(leftMessage.createdAt).getTime()
    );
  });
}

function getOldestMessageId(messages: ChatMessage[]): string | undefined {
  return messages[messages.length - 1]?.id;
}

function shouldExpectOlderMessages(pageMessages: ChatMessage[]): boolean {
  return pageMessages.length === 50;
}

async function requestAndroidCameraPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true;
  }

  const result = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.CAMERA,
  );

  return result === PermissionsAndroid.RESULTS.GRANTED;
}

function getSelectedAsset(assets?: Asset[]): Asset | null {
  const asset = assets?.[0];

  if (!asset?.uri) {
    return null;
  }

  return asset;
}

function MessageListSeparator(): React.JSX.Element {
  return <View style={separatorStyles.separator} />;
}

const separatorStyles = StyleSheet.create({
  separator: {
    height: 12,
  },
});

export function ChatRoomScreen({ route }: Props): React.JSX.Element {
  const { roomId, messageId: targetMessageId } = route.params;
  const { user } = useAuth();
  const { theme } = useAppTheme();
  const {
    setActiveRoom,
    shouldPromptForRoomNotifications,
    setRoomNotificationsEnabled,
  } = useNotifications();
  const {
    getRoomById,
    getRecentMessages,
    getOlderMessages,
    subscribeToMessages,
    markRoomAsRead,
    sendMessage,
    sendImageMessage,
  } = useChat();
  const styles = createStyles(theme);
  const [room, setRoom] = useState<ChatRoom | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [inputText, setInputText] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);
  const [nextCursor, setNextCursor] = useState<string | undefined>(undefined);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [selectedImageUrl, setSelectedImageUrl] = useState<string | null>(null);
  const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(
    targetMessageId ?? null,
  );
  const messageListRef = useRef<FlatList<ChatMessage>>(null);
  const targetMessageLoadAttemptRef = useRef<string | null>(null);
  const highlightTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const targetMessageIndex = useMemo(
    () => messages.findIndex(message => message.id === targetMessageId),
    [messages, targetMessageId],
  );

  const handleNotificationPreferenceChange = useCallback(
    (enabled: boolean): void => {
      console.log('[notifications] prompt choice selected', {
        enabled,
        roomId,
        userId: user?.id ?? null,
      });
      setRoomNotificationsEnabled(roomId, enabled).catch((error: unknown) => {
        Alert.alert(
          'Unable to update notifications',
          error instanceof Error ? error.message : 'Please try again.',
        );
      });
    },
    [roomId, setRoomNotificationsEnabled, user?.id],
  );

  useFocusEffect(
    useCallback(() => {
      setActiveRoom(roomId);

      return () => {
        setActiveRoom(null);
      };
    }, [roomId, setActiveRoom]),
  );

  const promptForRoomNotifications = useCallback(async (): Promise<void> => {
    if (!user) {
      console.log('[notifications] prompt skipped because user is missing', {
        roomId,
      });
      return;
    }

    console.log('[notifications] checking whether to show room prompt', {
      roomId,
      userId: user.id,
    });
    const shouldPrompt = await shouldPromptForRoomNotifications(roomId);
    console.log('[notifications] room prompt decision resolved', {
      roomId,
      userId: user.id,
      shouldPrompt,
    });

    if (!shouldPrompt) {
      return;
    }

    console.log('[notifications] showing room notification prompt', {
      roomId,
      userId: user.id,
    });
    Alert.alert(
      'Enable notifications for this room?',
      'Get a push notification the next time someone else writes here.',
      [
        {
          text: 'No thanks',
          style: 'cancel',
          onPress: () => {
            console.log('[notifications] room notification prompt declined', {
              roomId,
              userId: user.id,
            });
            handleNotificationPreferenceChange(false);
          },
        },
        {
          text: 'Notify me',
          onPress: () => {
            console.log('[notifications] room notification prompt accepted', {
              roomId,
              userId: user.id,
            });
            handleNotificationPreferenceChange(true);
          },
        },
      ],
    );
  }, [
    handleNotificationPreferenceChange,
    roomId,
    shouldPromptForRoomNotifications,
    user,
  ]);

  const loadOlderMessages = useCallback(async (): Promise<void> => {
    if (isLoading || isLoadingMore || !hasMore || nextCursor === undefined) {
      return;
    }

    try {
      setIsLoadingMore(true);

      const olderMessagesPage = await getOlderMessages(roomId, nextCursor, 50);

      if (olderMessagesPage.messages.length === 0) {
        setHasMore(false);
        setNextCursor(undefined);
        return;
      }

      setMessages(currentMessages =>
        mergeMessages(olderMessagesPage.messages, currentMessages),
      );

      setNextCursor(olderMessagesPage.nextCursor);
      setHasMore(olderMessagesPage.nextCursor !== undefined);
    } catch (error) {
      Alert.alert(
        'Unable to load older messages',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setIsLoadingMore(false);
    }
  }, [getOlderMessages, hasMore, isLoading, isLoadingMore, nextCursor, roomId]);

  useEffect(() => {
    targetMessageLoadAttemptRef.current = null;
    setHighlightedMessageId(targetMessageId ?? null);
  }, [roomId, targetMessageId]);

  useEffect(() => {
    let isMounted = true;

    const loadRoomData = async (): Promise<void> => {
      setIsLoading(true);

      try {
        const [openedRoom, recentMessagesPage] = await Promise.all([
          getRoomById(roomId),
          getRecentMessages(roomId, 50),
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
        const mergedMessages = mergeMessages([], recentMessagesPage.messages);
        setMessages(mergedMessages);
        setNextCursor(
          recentMessagesPage.nextCursor ??
            (shouldExpectOlderMessages(mergedMessages)
              ? getOldestMessageId(mergedMessages)
              : undefined),
        );
        setHasMore(
          recentMessagesPage.nextCursor !== undefined ||
            shouldExpectOlderMessages(mergedMessages),
        );
        setErrorMessage(null);

        if (user !== null) {
          await markRoomAsRead(user.id, roomId);
        }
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

    loadRoomData().catch((error: unknown) => {
      console.warn('Unable to initialize the chat room.', error);
    });

    const unsubscribe = subscribeToMessages(
      roomId,
      nextMessages => {
        if (!isMounted) {
          return;
        }

        if (user !== null) {
          markRoomAsRead(user.id, roomId).catch((error: unknown) => {
            console.warn('Unable to mark the room as read.', error);
          });
        }

        setMessages(currentMessages => {
          if (currentMessages.length === 0) {
            const initialMessages = mergeMessages([], nextMessages).slice(0, 50);
            return initialMessages;
          }

          const currentMessageIds = new Set(
            currentMessages.map(message => message.id),
          );
          const oldestLoadedTimestamp = currentMessages[currentMessages.length - 1]
            ?.createdAt;
          const unseenRecentMessages = nextMessages.filter(message => {
            if (currentMessageIds.has(message.id)) {
              return false;
            }

            if (oldestLoadedTimestamp === undefined) {
              return true;
            }

            return (
              new Date(message.createdAt).getTime() >=
              new Date(oldestLoadedTimestamp).getTime()
            );
          });

          return mergeMessages(currentMessages, unseenRecentMessages);
        });

        setNextCursor(currentCursor => {
          if (currentCursor !== undefined) {
            return currentCursor;
          }

          const initialMessages = mergeMessages([], nextMessages).slice(0, 50);

          return shouldExpectOlderMessages(initialMessages)
            ? getOldestMessageId(initialMessages)
            : undefined;
        });
        setHasMore(currentHasMore => {
          return currentHasMore || shouldExpectOlderMessages(nextMessages);
        });
      },
      {
        onError: error => {
          if (!isMounted) {
            return;
          }

          setErrorMessage(error.message);
        },
      },
    );

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [getRecentMessages, getRoomById, markRoomAsRead, roomId, subscribeToMessages, user]);

  useEffect(() => {
    if (
      isLoading ||
      !targetMessageId ||
      targetMessageLoadAttemptRef.current === targetMessageId
    ) {
      return;
    }

    let isCancelled = false;

    const ensureTargetMessageIsLoaded = async (): Promise<void> => {
      if (messages.some(message => message.id === targetMessageId)) {
        targetMessageLoadAttemptRef.current = targetMessageId;
        return;
      }

      let cursor = nextCursor;
      let loadedMessages = messages;
      targetMessageLoadAttemptRef.current = targetMessageId;

      while (!isCancelled && cursor) {
        try {
          setIsLoadingMore(true);

          const olderMessagesPage = await getOlderMessages(roomId, cursor, 50);

          if (olderMessagesPage.messages.length === 0) {
            setHasMore(false);
            setNextCursor(undefined);
            return;
          }

          loadedMessages = mergeMessages(olderMessagesPage.messages, loadedMessages);
          cursor = olderMessagesPage.nextCursor;

          setMessages(loadedMessages);
          setNextCursor(cursor);
          setHasMore(cursor !== undefined);

          if (loadedMessages.some(message => message.id === targetMessageId)) {
            return;
          }
        } catch (error) {
          console.warn('Unable to load the target chat message.', error);
          return;
        } finally {
          if (!isCancelled) {
            setIsLoadingMore(false);
          }
        }
      }
    };

    ensureTargetMessageIsLoaded().catch((error: unknown) => {
      console.warn('Unable to load the target chat message.', error);
    });

    return () => {
      isCancelled = true;
    };
  }, [getOlderMessages, isLoading, messages, nextCursor, roomId, targetMessageId]);

  useEffect(() => {
    if (targetMessageId === undefined || targetMessageIndex < 0) {
      return;
    }

    setHighlightedMessageId(targetMessageId);

    if (highlightTimeoutRef.current) {
      clearTimeout(highlightTimeoutRef.current);
    }

    const scrollToTargetMessage = (): void => {
      messageListRef.current?.scrollToIndex({
        animated: true,
        index: targetMessageIndex,
        viewPosition: 0.5,
      });
    };

    const animationFrameHandle = requestAnimationFrame(scrollToTargetMessage);

    highlightTimeoutRef.current = setTimeout(() => {
      setHighlightedMessageId(currentMessageId =>
        currentMessageId === targetMessageId ? null : currentMessageId,
      );
    }, 4000);

    return () => {
      cancelAnimationFrame(animationFrameHandle);

      if (highlightTimeoutRef.current) {
        clearTimeout(highlightTimeoutRef.current);
      }
    };
  }, [targetMessageId, targetMessageIndex]);

  const handleSendMessage = useCallback(async (): Promise<void> => {
    const trimmedText = inputText.trim();

    if (trimmedText.length === 0 || isSending) {
      return;
    }

    try {
      console.log('[notifications] send button pressed', {
        roomId,
        userId: user?.id ?? null,
        messageType: 'text',
      });
      setIsSending(true);

      await sendMessage({
        roomId,
        text: trimmedText,
      });
      console.log('[notifications] message write success', {
        roomId,
        userId: user?.id ?? null,
        messageType: 'text',
      });

      setInputText('');

      await promptForRoomNotifications();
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
    promptForRoomNotifications,
    roomId,
    sendMessage,
    user,
  ]);

  const handlePickedImage = useCallback(
    async (asset: Asset | null): Promise<void> => {
      if (!asset?.uri || isSending) {
        return;
      }

      try {
        console.log('[notifications] send button pressed', {
          roomId,
          userId: user?.id ?? null,
          messageType: 'image',
        });
        setIsSending(true);
        await sendImageMessage({
          roomId,
          imageUri: asset.uri,
        });
        console.log('[notifications] message write success', {
          roomId,
          userId: user?.id ?? null,
          messageType: 'image',
        });

        await promptForRoomNotifications();
      } catch (error) {
        Alert.alert(
          'Unable to send image',
          error instanceof Error ? error.message : 'Please try again.',
        );
      } finally {
        setIsSending(false);
      }
    },
    [
      isSending,
      promptForRoomNotifications,
      roomId,
      sendImageMessage,
      user,
    ],
  );

  const handleChooseFromGallery = useCallback(async (): Promise<void> => {
    const options: ImageLibraryOptions = {
      mediaType: 'photo',
      quality: 0.8,
      selectionLimit: 1,
    };

    const result = await launchImageLibrary(options);

    if (result.didCancel) {
      return;
    }

    if (result.errorMessage) {
      Alert.alert('Unable to open gallery', result.errorMessage);
      return;
    }

    await handlePickedImage(getSelectedAsset(result.assets));
  }, [handlePickedImage]);

  const handleTakePhoto = useCallback(async (): Promise<void> => {
    const hasPermission = await requestAndroidCameraPermission();

    if (!hasPermission) {
      Alert.alert('Camera unavailable', 'Camera permission was denied.');
      return;
    }

    const options: CameraOptions = {
      mediaType: 'photo',
      quality: 0.8,
      saveToPhotos: false,
    };

    const result = await launchCamera(options);

    if (result.didCancel) {
      return;
    }

    if (result.errorMessage) {
      Alert.alert('Unable to open camera', result.errorMessage);
      return;
    }

    await handlePickedImage(getSelectedAsset(result.assets));
  }, [handlePickedImage]);

  const promptForImageSource = useCallback((): void => {
    Alert.alert('Send image', 'Choose an image source.', [
      {
        text: 'Camera',
        onPress: () => {
          handleTakePhoto().catch((error: unknown) => {
            console.warn('Unable to launch the camera flow.', error);
          });
        },
      },
      {
        text: 'Gallery',
        onPress: () => {
          handleChooseFromGallery().catch((error: unknown) => {
            console.warn('Unable to launch the gallery flow.', error);
          });
        },
      },
      {
        text: 'Cancel',
        style: 'cancel',
      },
    ]);
  }, [handleChooseFromGallery, handleTakePhoto]);

  const isSendDisabled = inputText.trim().length === 0 || isSending;

  const handleLoadOlderMessagesPress = useCallback((): void => {
    loadOlderMessages().catch((error: unknown) => {
      console.warn('Unable to load older chat messages.', error);
    });
  }, [loadOlderMessages]);

  const handleSendMessagePress = useCallback((): void => {
    handleSendMessage().catch((error: unknown) => {
      console.warn('Unable to trigger message sending.', error);
    });
  }, [handleSendMessage]);

  const renderMessage: ListRenderItem<ChatMessage> = ({ item }) => {
    const isHighlighted = item.id === highlightedMessageId;

    return (
      <View
        style={[
          styles.messageCard,
          isHighlighted ? styles.highlightedMessageCard : null,
        ]}
      >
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

          {item.type === 'image' && item.imageUrl ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => setSelectedImageUrl(item.imageUrl ?? null)}
            >
              <Image
                source={{ uri: item.imageUrl }}
                style={styles.messageImage}
                resizeMode="contain"
              />
            </Pressable>
          ) : null}

          {item.text ? (
            <Text style={styles.messageText}>{item.text}</Text>
          ) : null}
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
        ref={messageListRef}
        contentContainerStyle={
          messages.length === 0 ? styles.emptyListContent : styles.listContent
        }
        data={messages}
        inverted
        keyExtractor={item => item.id}
        renderItem={renderMessage}
        onEndReached={handleLoadOlderMessagesPress}
        onEndReachedThreshold={0.2}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={MessageListSeparator}
        onScrollToIndexFailed={info => {
          setTimeout(() => {
            messageListRef.current?.scrollToIndex({
              animated: true,
              index: info.index,
              viewPosition: 0.5,
            });
          }, 250);
        }}
        ListFooterComponent={
          isLoadingMore ? (
            <View style={styles.paginationLoader}>
              <ActivityIndicator size="small" />
            </View>
          ) : hasMore ? (
            <Pressable
              accessibilityRole="button"
              onPress={handleLoadOlderMessagesPress}
              style={({ pressed }) => [
                styles.paginationButton,
                pressed ? styles.paginationButtonPressed : null,
              ]}
            >
              <Text style={styles.paginationButtonText}>Load older messages</Text>
            </Pressable>
          ) : null
        }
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
        <Pressable
          accessibilityRole="button"
          onPress={promptForImageSource}
          disabled={isSending}
          style={({ pressed }) => [
            styles.attachButton,
            isSending ? styles.attachButtonDisabled : null,
            pressed && !isSending ? styles.attachButtonPressed : null,
          ]}
        >
          <Text style={styles.attachButtonText}>+</Text>
        </Pressable>

        <TextInput
          value={inputText}
          onChangeText={setInputText}
          placeholder="Write a message..."
          placeholderTextColor={theme.colors.textSubtle}
          style={styles.input}
          multiline
          editable={!isSending}
        />

        <Pressable
          accessibilityRole="button"
          onPress={handleSendMessagePress}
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

      <Modal
        animationType="fade"
        transparent
        visible={selectedImageUrl !== null}
        onRequestClose={() => setSelectedImageUrl(null)}
      >
        <View style={styles.imageModalOverlay}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setSelectedImageUrl(null)}
            style={styles.imageModalCloseButton}
          >
            <Text style={styles.imageModalCloseText}>Close</Text>
          </Pressable>

          <ScrollView
            contentContainerStyle={styles.imageModalContent}
            maximumZoomScale={3}
            minimumZoomScale={1}
          >
            {selectedImageUrl ? (
              <Image
                source={{ uri: selectedImageUrl }}
                style={styles.fullScreenImage}
                resizeMode="contain"
              />
            ) : null}
          </ScrollView>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    container: {
      backgroundColor: theme.colors.background,
      flex: 1,
    },
    header: {
      borderBottomColor: theme.colors.border,
      borderBottomWidth: 1,
      paddingHorizontal: spacing.lg,
      paddingVertical: 16,
    },
    roomName: {
      color: theme.colors.text,
      fontSize: 24,
      fontWeight: '700',
      marginBottom: 4,
    },
    roomDescription: {
      color: theme.colors.textMuted,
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
    messageCard: {
      alignItems: 'flex-start',
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      borderRadius: 16,
      borderWidth: 1,
      flexDirection: 'row',
      padding: 16,
    },
    highlightedMessageCard: {
      borderColor: theme.colors.primary,
      borderWidth: 2,
    },
    avatar: {
      backgroundColor: theme.colors.surfaceMuted,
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
      color: theme.colors.textMuted,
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
      color: theme.colors.text,
      flex: 1,
      fontSize: 16,
      fontWeight: '600',
      marginRight: 12,
    },
    messageDate: {
      color: theme.colors.textMuted,
      fontSize: 12,
    },
    messageText: {
      color: theme.colors.text,
      fontSize: 15,
      lineHeight: 22,
      marginTop: 10,
    },
    messageImage: {
      backgroundColor: 'transparent',
      borderRadius: 12,
      height: 220,
      width: '100%',
    },
    imageModalOverlay: {
      backgroundColor: theme.colors.overlay,
      flex: 1,
    },
    imageModalCloseButton: {
      alignSelf: 'flex-end',
      paddingHorizontal: 20,
      paddingTop: 18,
      paddingBottom: 10,
    },
    imageModalCloseText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '600',
    },
    imageModalContent: {
      alignItems: 'center',
      flexGrow: 1,
      justifyContent: 'center',
      paddingHorizontal: spacing.lg,
      paddingBottom: spacing.xl,
    },
    fullScreenImage: {
      height: '100%',
      maxHeight: 720,
      width: '100%',
    },
    composerContainer: {
      alignItems: 'flex-end',
      backgroundColor: theme.colors.surface,
      borderTopColor: theme.colors.border,
      borderTopWidth: 1,
      flexDirection: 'row',
      paddingHorizontal: spacing.lg,
      paddingVertical: 12,
    },
    attachButton: {
      alignItems: 'center',
      backgroundColor: theme.colors.surfaceMuted,
      borderRadius: 12,
      height: 44,
      justifyContent: 'center',
      marginRight: 12,
      width: 44,
    },
    attachButtonDisabled: {
      opacity: 0.6,
    },
    attachButtonPressed: {
      opacity: 0.85,
    },
    attachButtonText: {
      color: theme.colors.text,
      fontSize: 24,
      fontWeight: '600',
      lineHeight: 26,
    },
    input: {
      backgroundColor: theme.colors.surfaceMuted,
      borderColor: theme.colors.border,
      borderRadius: 14,
      borderWidth: 1,
      color: theme.colors.text,
      flex: 1,
      fontSize: 15,
      marginRight: 12,
      maxHeight: 120,
      minHeight: 44,
      paddingBottom: 12,
      paddingHorizontal: 14,
      paddingTop: 12,
    },
    sendButton: {
      alignItems: 'center',
      backgroundColor: theme.colors.primary,
      borderRadius: 12,
      justifyContent: 'center',
      minHeight: 44,
      paddingHorizontal: 16,
    },
    sendButtonDisabled: {
      backgroundColor: theme.colors.primaryMuted,
    },
    sendButtonPressed: {
      opacity: 0.85,
    },
    sendButtonText: {
      color: theme.colors.onPrimary,
      fontSize: 14,
      fontWeight: '600',
    },
    centeredContainer: {
      alignItems: 'center',
      backgroundColor: theme.colors.background,
      flex: 1,
      justifyContent: 'center',
      padding: spacing.lg,
    },
    statusTitle: {
      color: theme.colors.text,
      fontSize: 20,
      fontWeight: '600',
      marginBottom: 8,
      textAlign: 'center',
    },
    statusText: {
      color: theme.colors.textMuted,
      fontSize: 15,
      lineHeight: 22,
      textAlign: 'center',
    },
    emptyState: {
      alignItems: 'center',
    },
    paginationLoader: {
      paddingVertical: 12,
    },
    paginationButton: {
      alignItems: 'center',
      alignSelf: 'center',
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      borderRadius: 999,
      borderWidth: 1,
      paddingHorizontal: 16,
      paddingVertical: 10,
    },
    paginationButtonPressed: {
      opacity: 0.85,
    },
    paginationButtonText: {
      color: theme.colors.text,
      fontSize: 13,
      fontWeight: '600',
    },
  });
}
