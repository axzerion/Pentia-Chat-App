import { AppUser, Unsubscribe } from '../../../shared/types';

// Describes the authentication operations used by the auth feature.
export interface AuthRepository {
  getCurrentUser(): Promise<AppUser | null>;
  subscribeToAuthState(listener: (user: AppUser | null) => void): Unsubscribe;
  signInWithGoogle(): Promise<AppUser>;
  signInWithFacebook(): Promise<AppUser>;
  signOut(): Promise<void>;
}
