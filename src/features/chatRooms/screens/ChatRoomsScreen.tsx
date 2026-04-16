import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Button,
  FlatList,
  ListRenderItem,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SignedInUserBar } from '../../../shared/components';
import { ROUTES } from '../../../shared/constants';
import { useAuth } from '../../auth/contexts/AuthContext';
import { useChat } from '../../chatRoom/contexts/ChatContext';
import { useAppTheme } from '../../../shared/theme/ThemeContext';
import { ChatRoom, RootStackParamList } from '../../../shared/types';
import { AppTheme, spacing } from '../../../shared/theme';
import { warnWithError } from '../../../shared/utils/errors';

type Props = NativeStackScreenProps<
  RootStackParamList,
  typeof ROUTES.ChatRooms
>;

function RoomListSeparator(): React.JSX.Element {
  return <View style={separatorStyles.separator} />;
}

const separatorStyles = StyleSheet.create({
  separator: {
    height: 12,
  },
});

function formatLastMessageTime(value?: string): string {
  if (!value) {
    return 'No messages yet';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'No messages yet';
  }

  const now = new Date();

  if (now.toDateString() === date.toDateString()) {
    return date.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  return date.toLocaleDateString([], {
    day: 'numeric',
    month: 'short',
  });
}

function getLastMessageContext(room: ChatRoom): string {
  const preview = room.lastMessagePreview ?? room.lastMessageText;
  const senderName = room.lastMessageSenderName?.trim();

  if (!preview || preview.trim().length === 0) {
    return 'No messages yet';
  }

  if (!senderName) {
    return preview.trim();
  }

  return `${senderName}: ${preview.trim()}`;
}

// Renders the chat room list and handles room entry from the overview screen.
export function ChatRoomsScreen(props: Props): React.JSX.Element {
  const { navigation } = props;
  const { user, signOut } = useAuth();
  const { theme } = useAppTheme();
  const { getChatRoomsWithUnreadCounts, subscribeToChatRoomsWithUnreadCounts } =
    useChat();
  const styles = createStyles(theme);
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadRooms = useCallback(
    async (options?: { isRefresh?: boolean }): Promise<void> => {
      const isRefresh = options?.isRefresh ?? false;

      if (isRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      try {
        if (user === null) {
          setRooms([]);
          setErrorMessage(null);
          return;
        }

        const fetchedRooms = await getChatRoomsWithUnreadCounts(user.id);
        setRooms(fetchedRooms);
        setErrorMessage(null);
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to load chat rooms right now.';

        setErrorMessage(message);
      } finally {
        if (isRefresh) {
          setIsRefreshing(false);
        } else {
          setIsLoading(false);
        }
      }
    },
    [getChatRoomsWithUnreadCounts, user],
  );

  const loadRoomsSafely = useCallback(
    (options?: { isRefresh?: boolean }): void => {
      loadRooms(options).catch(error => {
        warnWithError('Unable to load chat rooms.', error);
      });
    },
    [loadRooms],
  );

  useEffect(() => {
    if (user === null) {
      setRooms([]);
      setIsLoading(false);
      return;
    }

    loadRoomsSafely();

    return subscribeToChatRoomsWithUnreadCounts(
      user.id,
      nextRooms => {
        setRooms(nextRooms);
        setErrorMessage(null);
        setIsLoading(false);
      },
      {
        onError: error => {
          setErrorMessage(error.message);
          setIsLoading(false);
        },
      },
    );
  }, [loadRoomsSafely, subscribeToChatRoomsWithUnreadCounts, user]);

  useFocusEffect(
    useCallback(() => {
      if (user === null) {
        return undefined;
      }

      loadRoomsSafely();

      return undefined;
    }, [loadRoomsSafely, user]),
  );

  const handleSignOut = async (): Promise<void> => {
    await signOut();
  };

  const handleOpenRoom = (roomId: string): void => {
    navigation.navigate(ROUTES.ChatRoom, { roomId });
  };

  const renderRoom: ListRenderItem<ChatRoom> = ({ item }) => {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => handleOpenRoom(item.id)}
        style={({ pressed }) => [
          styles.roomRow,
          pressed ? styles.roomRowPressed : null,
        ]}
      >
        <View style={styles.roomContent}>
          <View style={styles.roomTopRow}>
            <View style={styles.roomHeader}>
              <Text numberOfLines={1} style={styles.roomName}>
                {item.name}
              </Text>
              <Text numberOfLines={2} style={styles.roomDescription}>
                {item.description ?? 'No description available.'}
              </Text>
            </View>
            <View style={styles.roomMeta}>
              <Text style={styles.lastMessageTime}>
                {formatLastMessageTime(item.lastMessageAt)}
              </Text>
              <Text
                numberOfLines={2}
                ellipsizeMode="tail"
                style={styles.lastMessageContext}
              >
                {getLastMessageContext(item)}
              </Text>
              {item.unreadCount > 0 ? (
                <View style={styles.unreadBadge}>
                  <Text style={styles.unreadBadgeText}>
                    {item.unreadCount > 99 ? '99+' : item.unreadCount}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>
        <Text style={styles.chevron}>{'>'}</Text>
      </Pressable>
    );
  };

  const keyExtractor = (item: ChatRoom): string => item.id;

  if (isLoading) {
    return (
      <View style={styles.centeredContainer}>
        <ActivityIndicator size="large" />
        <Text style={styles.statusText}>Loading chat rooms...</Text>
      </View>
    );
  }

  if (errorMessage !== null && rooms.length === 0) {
    return (
      <View style={styles.centeredContainer}>
        <Text style={styles.statusTitle}>Could not load rooms</Text>
        <Text style={styles.statusText}>{errorMessage}</Text>
        <Button title="Try Again" onPress={() => loadRoomsSafely()} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTextContainer}>
          <Text style={styles.title}>Chat Rooms</Text>
          <Text style={styles.subtitle}>Choose a room to continue chatting.</Text>
        </View>
      </View>

      {errorMessage !== null ? (
        <View style={styles.inlineErrorContainer}>
          <Text style={styles.inlineErrorText}>{errorMessage}</Text>
        </View>
      ) : null}

      <FlatList
        contentContainerStyle={
          rooms.length === 0 ? styles.emptyListContent : styles.listContent
        }
        data={rooms}
        keyExtractor={keyExtractor}
        renderItem={renderRoom}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadRoomsSafely({ isRefresh: true })}
          />
        }
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={RoomListSeparator}
        ListEmptyComponent={
          <View style={styles.emptyStateContainer}>
            <Text style={styles.statusTitle}>No chat rooms available</Text>
            <Text style={styles.statusText}>
              Pull down to refresh and try again.
            </Text>
          </View>
        }
      />

      {user ? <SignedInUserBar user={user} onSignOut={handleSignOut} /> : null}
    </View>
  );
}

function createStyles(theme: AppTheme) {
  return StyleSheet.create({
  container: {
    backgroundColor: theme.colors.background,
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  headerTextContainer: {
    flex: 1,
    marginRight: 12,
  },
  title: {
    color: theme.colors.text,
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    color: theme.colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  listContent: {
    paddingBottom: spacing.lg,
  },
  emptyListContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: spacing.lg,
  },
  roomRow: {
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    minHeight: 84,
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  roomRowPressed: {
    backgroundColor: theme.colors.surfaceMuted,
  },
  roomContent: {
    flex: 1,
    marginRight: 12,
  },
  roomTopRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  roomHeader: {
    flex: 1,
  },
  roomName: {
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 6,
    marginRight: 10,
  },
  roomMeta: {
    alignItems: 'flex-end',
    flexShrink: 0,
    marginLeft: 12,
  },
  lastMessageTime: {
    color: theme.colors.textMuted,
    fontSize: 12,
    marginBottom: 4,
  },
  lastMessageContext: {
    color: theme.colors.textSubtle,
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 6,
    maxWidth: 120,
    textAlign: 'right',
  },
  roomDescription: {
    color: theme.colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  unreadBadge: {
    alignItems: 'center',
    backgroundColor: theme.colors.danger,
    borderRadius: 999,
    justifyContent: 'center',
    minWidth: 24,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  unreadBadgeText: {
    color: theme.colors.onPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  chevron: {
    color: theme.colors.textSubtle,
    fontSize: 24,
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
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  emptyStateContainer: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  inlineErrorContainer: {
    backgroundColor: theme.mode === 'dark' ? '#381717' : '#FEF2F2',
    borderColor: theme.mode === 'dark' ? '#6B2222' : '#FECACA',
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  inlineErrorText: {
    color: theme.colors.danger,
    fontSize: 14,
    lineHeight: 20,
  },
  });
}
