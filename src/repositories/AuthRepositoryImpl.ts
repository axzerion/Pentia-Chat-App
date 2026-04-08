import { AppUser } from '../models';
import { AuthRepository } from './AuthRepository';
import { Unsubscribe } from '../types';

export class AuthRepositoryImpl implements AuthRepository {
  private currentUser: AppUser | null = null;

  async getCurrentUser(): Promise<AppUser | null> {
    return this.currentUser;
  }

  subscribeToAuthState(listener: (user: AppUser | null) => void): Unsubscribe {
    void listener;
    return () => {};
  }

  async signInWithGoogle(): Promise<AppUser> {
    const user: AppUser = {
      id: '1',
      displayName: 'Test User',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.currentUser = user;
    return user;
  }

  async signInWithFacebook(): Promise<AppUser> {
    throw new Error('Not implemented');
  }

  async signOut(): Promise<void> {
    this.currentUser = null;
  }
}

export const authRepository = new AuthRepositoryImpl();