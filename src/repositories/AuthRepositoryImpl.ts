import { AppUser } from '../models';
import { AuthRepository } from './AuthRepository';
import { Unsubscribe } from '../types';

export class AuthRepositoryImpl implements AuthRepository {
  private currentUser: AppUser | null = null;
  private listeners: Array<(user: AppUser | null) => void> = [];

  async getCurrentUser(): Promise<AppUser | null> {
    return this.currentUser;
  }

  subscribeToAuthState(listener: (user: AppUser | null) => void): Unsubscribe {
    this.listeners.push(listener);

    listener(this.currentUser);

    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notifyAuthStateChanged(): void {
    this.listeners.forEach(listener => listener(this.currentUser));
  }

  async signInWithGoogle(): Promise<AppUser> {
    const now = new Date().toISOString();

    const user: AppUser = {
      id: '1',
      displayName: 'Test User',
      createdAt: now,
      updatedAt: now,
    };

    this.currentUser = user;
    this.notifyAuthStateChanged();

    return user;
  }

  async signInWithFacebook(): Promise<AppUser> {
    throw new Error('Not implemented');
  }

  async signOut(): Promise<void> {
    this.currentUser = null;
    this.notifyAuthStateChanged();
  }
}

export const authRepository = new AuthRepositoryImpl();
