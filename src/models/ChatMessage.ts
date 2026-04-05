import { AppUser } from './AppUser';

export interface ChatMessage {
  id: string;
  roomId: string;
  text: string;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
  sender: Pick<AppUser, 'id' | 'displayName' | 'avatarUrl'>;
}
