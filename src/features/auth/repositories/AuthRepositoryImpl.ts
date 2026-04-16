import auth, { FirebaseAuthTypes } from '@react-native-firebase/auth';
import { AccessToken, LoginManager, Settings } from 'react-native-fbsdk-next';
import {
  GoogleSignin,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { AppUser, Unsubscribe } from '../../../shared/types';
import { warnWithError } from '../../../shared/utils/errors';
import { notificationRepository } from '../../notifications';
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
    return require('../../../../android/app/google-services.json') as GoogleServicesConfig;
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
  // Normalizes Firebase auth users into the app's shared user shape.
  const timestamp = new Date().toISOString();
  const createdAt = user.metadata.creationTime
    ? new Date(user.metadata.creationTime).toISOString()
    : timestamp;
  const updatedAt = user.metadata.lastSignInTime
    ? new Date(user.metadata.lastSignInTime).toISOString()
    : createdAt;

  return {
    id: user.uid,
    displayName: user.displayName ?? 'Anonymous',
    email: user.email ?? undefined,
    avatarUrl: user.photoURL ?? undefined,
    createdAt,
    updatedAt,
  };
}

// Implements Firebase-backed authentication for Google and Facebook sign-in.
export class AuthRepositoryImpl implements AuthRepository {
  constructor() {
    GoogleSignin.configure(getGoogleSignInConfiguration());
    Settings.initializeSDK();
  }

  async getCurrentUser(): Promise<AppUser | null> {
    const currentUser = auth().currentUser;

    return currentUser ? mapFirebaseUser(currentUser) : null;
  }

  subscribeToAuthState(listener: (user: AppUser | null) => void): Unsubscribe {
    return auth().onAuthStateChanged(user => {
      const mappedUser = user ? mapFirebaseUser(user) : null;

      if (mappedUser) {
        notificationRepository.saveUserProfile(mappedUser).catch(error => {
          warnWithError('Unable to persist the signed-in user profile.', error);
        });
      }

      listener(mappedUser);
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
      const signedInUser = mapFirebaseUser(userCredential.user);

      await notificationRepository.saveUserProfile(signedInUser);

      return signedInUser;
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
    try {
      // Reset any stale native Facebook session before starting a new login attempt.
      LoginManager.logOut();

      const loginResult = await LoginManager.logInWithPermissions([
        'public_profile',
        'email',
      ]);

      if (loginResult.isCancelled) {
        throw new Error('Facebook Sign-In was cancelled.');
      }

      const accessToken = await AccessToken.getCurrentAccessToken();

      if (!accessToken?.accessToken) {
        throw new Error(
          'Facebook Sign-In did not return an access token. Verify the Facebook app configuration.',
        );
      }

      const facebookCredential = auth.FacebookAuthProvider.credential(
        accessToken.accessToken,
      );
      const userCredential = await auth().signInWithCredential(
        facebookCredential,
      );
      const signedInUser = mapFirebaseUser(userCredential.user);

      await notificationRepository.saveUserProfile(signedInUser);

      return signedInUser;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }

      throw new Error('Facebook Sign-In failed.');
    }
  }

  async signOut(): Promise<void> {
    await auth().signOut();
  }
}

export const authRepository = new AuthRepositoryImpl();
