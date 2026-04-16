import { ISODateString } from './ISODateString';

export interface AppUser {
  id: string;
  displayName: string;
  email?: string;
  avatarUrl?: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  lastSeenAt?: ISODateString;
  isOnline?: boolean;
}
