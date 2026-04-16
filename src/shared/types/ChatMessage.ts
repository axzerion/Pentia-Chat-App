import { AppUser } from './AppUser';
import { ISODateString } from './ISODateString';

export interface ChatMessage {
  id: string;
  roomId: string;
  type?: 'text' | 'image';
  text?: string;
  imageUrl?: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  sender: Pick<AppUser, 'id' | 'displayName' | 'avatarUrl'>;
}
