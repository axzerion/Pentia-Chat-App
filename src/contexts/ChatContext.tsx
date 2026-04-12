import React, { PropsWithChildren, createContext, useContext } from 'react';
import { ChatMessage, ChatRoom } from '../models';
import { chatRepository } from '../repositories';
import {
  MessagePage,
  SendTextMessageInput,
  SubscriptionOptions,
  Unsubscribe,
} from '../types';

interface ChatContextValue {
  getChatRooms(): Promise<ChatRoom[]>;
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
}

const ChatContext = createContext<ChatContextValue | undefined>(undefined);

export function ChatProvider({
  children,
}: PropsWithChildren): React.JSX.Element {
  const value: ChatContextValue = {
    getChatRooms: () => chatRepository.getChatRooms(),
    subscribeToChatRooms: (listener, options) =>
      chatRepository.subscribeToChatRooms(listener, options),
    getRoomById: roomId => chatRepository.openRoom(roomId),
    getRecentMessages: (roomId, limit) =>
      chatRepository.getRecentMessages(roomId, limit),
    getOlderMessages: (roomId, cursor, limit) =>
      chatRepository.getOlderMessages(roomId, cursor, limit),
    subscribeToMessages: (roomId, listener, options) =>
      chatRepository.subscribeToMessages(roomId, listener, options),
    sendMessage: input => chatRepository.sendMessage(input),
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
