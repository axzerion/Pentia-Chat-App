import { ChatMessage, ChatRoom } from '../models';

export interface ChatRepository {
  getRooms(): Promise<ChatRoom[]>;
  getRoomById(roomId: string): Promise<ChatRoom | null>;
  getMessages(roomId: string): Promise<ChatMessage[]>;
}
