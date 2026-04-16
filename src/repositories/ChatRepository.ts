import { ChatMessage, ChatRoom } from '../models';
import {
  MessagePage,
  SendImageMessageInput,
  SendTextMessageInput,
  SubscriptionOptions,
  Unsubscribe,
} from '../types';

export interface ChatRepository {
  getChatRooms(): Promise<ChatRoom[]>;
  getChatRoomsWithUnreadCounts(userId: string): Promise<ChatRoom[]>;
  getRoomReadState(userId: string, roomId: string): Promise<string | undefined>;
  markRoomAsRead(userId: string, roomId: string): Promise<void>;
  getUnreadCount(userId: string, roomId: string): Promise<number>;
  subscribeToChatRooms(
    listener: (rooms: ChatRoom[]) => void,
    options?: SubscriptionOptions,
  ): Unsubscribe;
  getRooms(): Promise<ChatRoom[]>;
  openRoom(roomId: string): Promise<ChatRoom | null>;
  getRoomById(roomId: string): Promise<ChatRoom | null>;
  getRecentMessages(roomId: string, limit?: number): Promise<MessagePage>;
  getOlderMessages(
    roomId: string,
    cursor: string,
    limit?: number,
  ): Promise<MessagePage>;
  sendMessage(input: SendTextMessageInput): Promise<ChatMessage>;
  sendTextMessage(input: SendTextMessageInput): Promise<ChatMessage>;
  sendImageMessage(input: SendImageMessageInput): Promise<ChatMessage>;
  hasUserSentMessageInRoom(userId: string, roomId: string): Promise<boolean>;
  subscribeToMessages(
    roomId: string,
    listener: (messages: ChatMessage[]) => void,
    options?: SubscriptionOptions,
  ): Unsubscribe;
  subscribeToRoomMessages(
    roomId: string,
    listener: (messages: ChatMessage[]) => void,
    options?: SubscriptionOptions,
  ): Unsubscribe;
  isSubscribedToRoomNotifications(roomId: string): Promise<boolean>;
}
