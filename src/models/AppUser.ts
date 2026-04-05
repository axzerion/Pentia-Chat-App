export interface AppUser {
  id: string;
  displayName: string;
  email: string;
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
  lastSeenAt?: string;
  isOnline: boolean;
}
