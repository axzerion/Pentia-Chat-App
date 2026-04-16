import type messagingModule from '@react-native-firebase/messaging';

type MessagingModule = typeof messagingModule;

let cachedMessagingModule: MessagingModule | null | undefined;
let hasLoggedMissingMessagingModule = false;

// Lazily resolves the native messaging module when it is available in the build.
export function getMessagingModule(): MessagingModule | null {
  if (cachedMessagingModule !== undefined) {
    return cachedMessagingModule;
  }

  try {
    const loadedModule = require('@react-native-firebase/messaging');
    cachedMessagingModule = (loadedModule.default ?? loadedModule) as MessagingModule;
  } catch {
    cachedMessagingModule = null;
  }

  return cachedMessagingModule;
}

export function logMissingMessagingModule(context: string): void {
  if (hasLoggedMissingMessagingModule) {
    return;
  }

  hasLoggedMissingMessagingModule = true;
  console.warn(
    `Firebase messaging is unavailable in the current native build during ${context}. Rebuild the Android app after installing @react-native-firebase/messaging to enable push notifications.`,
  );
}
