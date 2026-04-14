import { AppUser } from './AppUser';
import { ISODateString } from './ISODateString';

export interface ChatRoom {
  id: string;
  name: string;
  sortOrder: number;
  unreadCount: number;
  description?: string;
  imageUrl?: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  createdBy: Pick<AppUser, 'id' | 'displayName' | 'avatarUrl'>;
  memberIds: string[];
  lastMessageId?: string;
  lastMessageSenderName?: string;
  lastMessageText?: string;
  lastMessagePreview?: string;
  lastMessageAt?: ISODateString;
}
