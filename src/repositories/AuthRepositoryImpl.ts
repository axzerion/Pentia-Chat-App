import auth, { FirebaseAuthTypes } from '@react-native-firebase/auth';
import {
  GoogleSignin,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { AppUser } from '../models';
import { Unsubscribe } from '../types';
import { AuthRepository } from './AuthRepository';

interface GoogleServicesOAuthClient {
  client_id?: string;
  client_type?: number;
}

interface GoogleServicesClient {
  oauth_client?: GoogleServicesOAuthClient[];
  services?: {
    appinvite_service?: {
      other_platform_oauth_client?: GoogleServicesOAuthClient[];
    };
  };
}

interface GoogleServicesConfig {
  client?: GoogleServicesClient[];
}

const WEB_CLIENT_TYPE = 3;

function getGoogleServicesConfig(): GoogleServicesConfig | null {
  try {
    return require('../../android/app/google-services.json') as GoogleServicesConfig;
  } catch {
    return null;
  }
}

function extractWebClientId(config: GoogleServicesConfig | null): string | null {
  if (!config?.client) {
    return null;
  }

  for (const client of config.client) {
    const oauthClients = [
      ...(client.oauth_client ?? []),
      ...(client.services?.appinvite_service?.other_platform_oauth_client ?? []),
    ];

    const webClient = oauthClients.find(
      oauthClient =>
        oauthClient.client_type === WEB_CLIENT_TYPE &&
        typeof oauthClient.client_id === 'string' &&
        oauthClient.client_id.length > 0,
    );

    if (webClient?.client_id) {
      return webClient.client_id;
    }
  }

  return null;
}

function getGoogleSignInConfiguration(): { webClientId?: string } {
  const webClientId = extractWebClientId(getGoogleServicesConfig());

  if (!webClientId) {
    return {};
  }

  return { webClientId };
}

function getGoogleSignInSetupError(): Error {
  return new Error(
    'Google Sign-In is not fully configured. Enable Google in Firebase Authentication, add Android SHA fingerprints, and refresh android/app/google-services.json so it contains the web OAuth client ID.',
  );
}

function mapFirebaseUser(user: FirebaseAuthTypes.User): AppUser {
  const timestamp = new Date().toISOString();

  return {
    id: user.uid,
    displayName: user.displayName ?? 'Anonymous',
    email: user.email ?? undefined,
    avatarUrl: user.photoURL ?? undefined,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export class AuthRepositoryImpl implements AuthRepository {
  constructor() {
    GoogleSignin.configure(getGoogleSignInConfiguration());
  }

  async getCurrentUser(): Promise<AppUser | null> {
    const currentUser = auth().currentUser;

    return currentUser ? mapFirebaseUser(currentUser) : null;
  }

  subscribeToAuthState(listener: (user: AppUser | null) => void): Unsubscribe {
    return auth().onAuthStateChanged(user => {
      listener(user ? mapFirebaseUser(user) : null);
    });
  }

  async signInWithGoogle(): Promise<AppUser> {
    const webClientId = extractWebClientId(getGoogleServicesConfig());

    if (!webClientId) {
      throw getGoogleSignInSetupError();
    }

    try {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });

      const signInResult = await GoogleSignin.signIn();

      if (signInResult.type !== 'success') {
        throw new Error('Google Sign-In was cancelled.');
      }

      const { idToken } = signInResult.data;

      if (!idToken) {
        throw new Error(
          'Google Sign-In did not return an ID token. Verify the Firebase web client ID configuration.',
        );
      }

      const googleCredential = auth.GoogleAuthProvider.credential(idToken);
      const userCredential = await auth().signInWithCredential(googleCredential);

      return mapFirebaseUser(userCredential.user);
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === statusCodes.SIGN_IN_CANCELLED
      ) {
        throw new Error('Google Sign-In was cancelled.');
      }

      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE
      ) {
        throw new Error('Google Play Services is not available or needs an update.');
      }

      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === statusCodes.IN_PROGRESS
      ) {
        throw new Error('Google Sign-In is already in progress.');
      }

      if (error instanceof Error) {
        throw error;
      }

      throw new Error('Google Sign-In failed.');
    }
  }

  async signInWithFacebook(): Promise<AppUser> {
    throw new Error('Not implemented yet');
  }

  async signOut(): Promise<void> {
    await auth().signOut();
  }
}

export const authRepository = new AuthRepositoryImpl();
