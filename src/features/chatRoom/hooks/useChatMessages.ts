import { Alert } from 'react-native';
import { useCallback, useEffect, useState } from 'react';
import { useChat } from '../contexts/ChatContext';
import { ChatMessage, ChatRoom } from '../../../shared/types';
import { warnWithError } from '../../../shared/utils/errors.ts';

const MESSAGES_PAGE_SIZE = 50;

function mergeMessages(
  existingMessages: ChatMessage[],
  incomingMessages: ChatMessage[],
): ChatMessage[] {
  // Keeps one copy per message id while preserving newest-first ordering.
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
  return pageMessages.length === MESSAGES_PAGE_SIZE;
}

interface UseChatMessagesParams {
  roomId: string;
  targetMessageId?: string;
  userId?: string;
}

// Loads chat room data, messages, pagination, and realtime updates for a room.
export function useChatMessages({
  roomId,
  targetMessageId,
  userId,
}: UseChatMessagesParams) {
  const {
    getOlderMessages,
    getRecentMessages,
    getRoomById,
    markRoomAsRead,
    subscribeToMessages,
  } = useChat();
  const [room, setRoom] = useState<ChatRoom | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | undefined>(undefined);
  const [hasMore, setHasMore] = useState<boolean>(false);

  const loadOlderMessages = useCallback(async (): Promise<void> => {
    if (isLoading || isLoadingMore || !hasMore || nextCursor === undefined) {
      return;
    }

    try {
      setIsLoadingMore(true);

      const olderMessagesPage = await getOlderMessages(
        roomId,
        nextCursor,
        MESSAGES_PAGE_SIZE,
      );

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
    let isMounted = true;

    const loadRoomData = async (): Promise<void> => {
      // Loads the initial room snapshot and first page before realtime updates take over.
      setIsLoading(true);

      try {
        const [openedRoom, recentMessagesPage] = await Promise.all([
          getRoomById(roomId),
          getRecentMessages(roomId, MESSAGES_PAGE_SIZE),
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

        if (userId !== undefined) {
          await markRoomAsRead(userId, roomId);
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
      warnWithError('Unable to initialize the chat room.', error);
    });

    const unsubscribe = subscribeToMessages(
      roomId,
      nextMessages => {
        if (!isMounted) {
          return;
        }

        if (userId !== undefined) {
          markRoomAsRead(userId, roomId).catch((error: unknown) => {
            warnWithError('Unable to mark the room as read.', error);
          });
        }

        setMessages(currentMessages => {
          if (currentMessages.length === 0) {
            return mergeMessages([], nextMessages).slice(0, MESSAGES_PAGE_SIZE);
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

          const initialMessages = mergeMessages([], nextMessages).slice(
            0,
            MESSAGES_PAGE_SIZE,
          );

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
  }, [
    getRecentMessages,
    getRoomById,
    markRoomAsRead,
    roomId,
    subscribeToMessages,
    userId,
  ]);

  useEffect(() => {
    if (!targetMessageId || isLoading) {
      return;
    }

    let isCancelled = false;
    let hasAttemptedLoad = false;

    const ensureTargetMessageIsLoaded = async (): Promise<void> => {
      // Walks back through older pages until the deep-linked message is present or pages run out.
      if (messages.some(message => message.id === targetMessageId)) {
        return;
      }

      let cursor = nextCursor;
      let loadedMessages = messages;
      hasAttemptedLoad = true;

      while (!isCancelled && cursor) {
        try {
          setIsLoadingMore(true);

          const olderMessagesPage = await getOlderMessages(
            roomId,
            cursor,
            MESSAGES_PAGE_SIZE,
          );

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
          warnWithError('Unable to load the target chat message.', error);
          return;
        } finally {
          if (!isCancelled) {
            setIsLoadingMore(false);
          }
        }
      }
    };

    if (!hasAttemptedLoad) {
      ensureTargetMessageIsLoaded().catch((error: unknown) => {
        warnWithError('Unable to load the target chat message.', error);
      });
    }

    return () => {
      isCancelled = true;
    };
  }, [getOlderMessages, isLoading, messages, nextCursor, roomId, targetMessageId]);

  return {
    errorMessage,
    hasMore,
    isLoading,
    isLoadingMore,
    loadOlderMessages,
    messages,
    room,
  };
}
