import { ISODateString } from './ISODateString';

// Defines the shared app user model.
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
