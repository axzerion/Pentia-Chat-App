import { AppUser } from '../types';

// Builds consistent display names and avatar fallbacks for users.
export function getUserDisplayName(user: Pick<AppUser, 'displayName'>): string {
  const trimmedName = user.displayName.trim();

  return trimmedName.length > 0 ? trimmedName : 'Signed in';
}

export function getUserAvatarFallback(
  user: Pick<AppUser, 'displayName'>,
): string {
  return getUserDisplayName(user).charAt(0).toUpperCase() || '?';
}
