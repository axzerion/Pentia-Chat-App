import { ChatMessage, ChatRoom } from '../models';
import {
  MessagePage,
  SendImageMessageInput,
  SendTextMessageInput,
  Unsubscribe,
} from '../types';

export interface ChatRepository {
  getRooms(): Promise<ChatRoom[]>;
  openRoom(roomId: string): Promise<ChatRoom | null>;
  getRecentMessages(roomId: string, limit?: number): Promise<MessagePage>;
  getOlderMessages(
    roomId: string,
    cursor: string,
    limit?: number,
  ): Promise<MessagePage>;
  sendTextMessage(input: SendTextMessageInput): Promise<ChatMessage>;
  sendImageMessage(input: SendImageMessageInput): Promise<ChatMessage>;
  subscribeToRoomMessages(
    roomId: string,
    listener: (messages: ChatMessage[]) => void,
  ): Unsubscribe;
  isSubscribedToRoomNotifications(roomId: string): Promise<boolean>;
}
