import React, { createContext, PropsWithChildren, useContext } from 'react';
import {
  ChatMessage,
  ChatRoom,
  MessagePage,
  SendImageMessageInput,
  SendTextMessageInput,
  SubscriptionOptions,
  Unsubscribe,
} from '../../../shared/types';
import { chatRepository } from '../../chatRooms';

interface ChatContextValue {
  getChatRooms(): Promise<ChatRoom[]>;
  getChatRoomsWithUnreadCounts(userId: string): Promise<ChatRoom[]>;
  subscribeToChatRoomsWithUnreadCounts(
    userId: string,
    listener: (rooms: ChatRoom[]) => void,
    options?: SubscriptionOptions,
  ): Unsubscribe;
  getRoomReadState(userId: string, roomId: string): Promise<string | undefined>;
  markRoomAsRead(userId: string, roomId: string): Promise<void>;
  getUnreadCount(userId: string, roomId: string): Promise<number>;
  subscribeToChatRooms(
    listener: (rooms: ChatRoom[]) => void,
    options?: SubscriptionOptions,
  ): Unsubscribe;
  getRoomById(roomId: string): Promise<ChatRoom | null>;
  getRecentMessages(roomId: string, limit?: number): Promise<MessagePage>;
  getOlderMessages(
    roomId: string,
    cursor: string,
    limit?: number,
  ): Promise<MessagePage>;
  subscribeToMessages(
    roomId: string,
    listener: (messages: ChatMessage[]) => void,
    options?: SubscriptionOptions,
  ): Unsubscribe;
  sendMessage(input: SendTextMessageInput): Promise<ChatMessage>;
  sendImageMessage(input: SendImageMessageInput): Promise<ChatMessage>;
  hasUserSentMessageInRoom(userId: string, roomId: string): Promise<boolean>;
}

const ChatContext = createContext<ChatContextValue | undefined>(undefined);

// Exposes chat-room data access methods through a React context.
export function ChatProvider({
  children,
}: PropsWithChildren): React.JSX.Element {
  const value: ChatContextValue = {
    getChatRooms: () => chatRepository.getChatRooms(),
    getChatRoomsWithUnreadCounts: userId =>
      chatRepository.getChatRoomsWithUnreadCounts(userId),
    subscribeToChatRoomsWithUnreadCounts: (userId, listener, options) =>
      chatRepository.subscribeToChatRooms(
        async () => {
          try {
            listener(await chatRepository.getChatRoomsWithUnreadCounts(userId));
          } catch (error) {
            options?.onError?.(
              error instanceof Error
                ? error
                : new Error('Unable to load chat rooms with unread counts.'),
            );
          }
        },
        options,
      ),
    getRoomReadState: (userId, roomId) =>
      chatRepository.getRoomReadState(userId, roomId),
    markRoomAsRead: (userId, roomId) =>
      chatRepository.markRoomAsRead(userId, roomId),
    getUnreadCount: (userId, roomId) => chatRepository.getUnreadCount(userId, roomId),
    subscribeToChatRooms: (listener, options) =>
      chatRepository.subscribeToChatRooms(listener, options),
    getRoomById: roomId => chatRepository.getRoomById(roomId),
    getRecentMessages: (roomId, limit) =>
      chatRepository.getRecentMessages(roomId, limit),
    getOlderMessages: (roomId, cursor, limit) =>
      chatRepository.getOlderMessages(roomId, cursor, limit),
    subscribeToMessages: (roomId, listener, options) =>
      chatRepository.subscribeToMessages(roomId, listener, options),
    sendMessage: input => chatRepository.sendMessage(input),
    sendImageMessage: input => chatRepository.sendImageMessage(input),
    hasUserSentMessageInRoom: (userId, roomId) =>
      chatRepository.hasUserSentMessageInRoom(userId, roomId),
  };

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat(): ChatContextValue {
  const context = useContext(ChatContext);

  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider');
  }

  return context;
}
