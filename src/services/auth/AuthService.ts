import { AppUser } from '../../models';
import { Unsubscribe } from '../../types';

export interface AuthService {
  getCurrentUser(): Promise<AppUser | null>;
  subscribeToAuthState(listener: (user: AppUser | null) => void): Unsubscribe;
  signIn(email: string, password: string): Promise<AppUser>;
  signOut(): Promise<void>;
}
