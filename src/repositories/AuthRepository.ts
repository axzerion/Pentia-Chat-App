import { AppUser } from '../models';

export interface AuthRepository {
  getCurrentUser(): Promise<AppUser | null>;
  signIn(email: string, password: string): Promise<AppUser>;
  signOut(): Promise<void>;
}
