import { AppUser } from './AppUser';

export interface ChatRoom {
  id: string;
  name: string;
  description?: string;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: Pick<AppUser, 'id' | 'displayName' | 'avatarUrl'>;
  memberIds: string[];
  lastMessageId?: string;
  lastMessagePreview?: string;
  lastMessageAt?: string;
}
