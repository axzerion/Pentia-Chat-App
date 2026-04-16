import React, { createContext, PropsWithChildren, useContext, useEffect, useState, } from 'react';
import { AppUser } from '../../../shared/types';
import { authRepository } from '../repositories/AuthRepositoryImpl';

interface AuthContextValue {
  user: AppUser | null;
  isLoading: boolean;
  signInWithGoogle(): Promise<void>;
  signInWithFacebook(): Promise<void>;
  signOut(): Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// Exposes auth state and sign-in actions to the rest of the app.
export function AuthProvider({
  children,
}: PropsWithChildren): React.JSX.Element {
  const [user, setUser] = useState<AppUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {

    return authRepository.subscribeToAuthState(nextUser => {
      setUser(nextUser);
      setIsLoading(false);
    });
  }, []);

  const signInWithGoogle = async (): Promise<void> => {
    await authRepository.signInWithGoogle();
  };

  const signInWithFacebook = async (): Promise<void> => {
    await authRepository.signInWithFacebook();
  };

  const signOut = async (): Promise<void> => {
    await authRepository.signOut();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        signInWithGoogle,
        signInWithFacebook,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
}
