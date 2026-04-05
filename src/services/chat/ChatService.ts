import { ChatMessage, ChatRoom } from '../../models';

export interface ChatService {
  getRooms(): Promise<ChatRoom[]>;
  getRoomById(roomId: string): Promise<ChatRoom | null>;
  getMessages(roomId: string): Promise<ChatMessage[]>;
}
