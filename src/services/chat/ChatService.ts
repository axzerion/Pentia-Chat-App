import { ChatMessage, ChatRoom } from '../../models';
import {
  MessagePage,
  SendImageMessageInput,
  SendTextMessageInput,
  Unsubscribe,
} from '../../types';

export interface ChatService {
  getRooms(): Promise<ChatRoom[]>;
  getRoomById(roomId: string): Promise<ChatRoom | null>;
  getRecentMessages(roomId: string, limit?: number): Promise<MessagePage>;
  getOlderMessages(
    roomId: string,
    cursor: string,
    limit?: number,
  ): Promise<MessagePage>;
  sendTextMessage(input: SendTextMessageInput): Promise<ChatMessage>;
  sendImageMessage(input: SendImageMessageInput): Promise<ChatMessage>;
  subscribeToMessages(
    roomId: string,
    listener: (messages: ChatMessage[]) => void,
  ): Unsubscribe;
}
