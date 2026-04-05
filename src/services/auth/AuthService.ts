import { AppUser } from '../../models';
import { Unsubscribe } from '../../types';

export interface AuthService {
  getCurrentUser(): Promise<AppUser | null>;
  subscribeToAuthState(listener: (user: AppUser | null) => void): Unsubscribe;
  signInWithGoogle(): Promise<AppUser>;
  signInWithFacebook(): Promise<AppUser>;
  signOut(): Promise<void>;
}
