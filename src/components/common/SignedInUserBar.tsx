import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppUser } from '../../models';

interface SignedInUserBarProps {
  user: AppUser;
  onSignOut(): void;
}

function getDisplayName(user: AppUser): string {
  const trimmedName = user.displayName.trim();

  return trimmedName.length > 0 ? trimmedName : 'Signed in';
}

function getAvatarFallback(user: AppUser): string {
  return getDisplayName(user).charAt(0).toUpperCase() || '?';
}

export function SignedInUserBar({
  user,
  onSignOut,
}: SignedInUserBarProps): React.JSX.Element {
  const displayName = getDisplayName(user);
  const avatarUrl = user.avatarUrl?.trim();

  return (
    <View style={styles.container}>
      <View style={styles.userInfo}>
        {avatarUrl ? (
          <Image source={{ uri: avatarUrl }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarFallback]}>
            <Text style={styles.avatarFallbackText}>{getAvatarFallback(user)}</Text>
          </View>
        )}

        <View style={styles.textContainer}>
          <Text style={styles.label}>Signed in as</Text>
          <Text numberOfLines={1} style={styles.displayName}>
            {displayName}
          </Text>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={onSignOut}
        style={({ pressed }) => [
          styles.signOutButton,
          pressed ? styles.signOutButtonPressed : null,
        ]}
      >
        <Text style={styles.signOutButtonText}>Sign Out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E7EB',
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  userInfo: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    marginRight: 12,
  },
  avatar: {
    backgroundColor: '#E5E7EB',
    borderRadius: 18,
    height: 36,
    width: 36,
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarFallbackText: {
    color: '#374151',
    fontSize: 14,
    fontWeight: '700',
  },
  textContainer: {
    flex: 1,
    marginLeft: 10,
  },
  label: {
    color: '#6B7280',
    fontSize: 12,
    marginBottom: 2,
  },
  displayName: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '600',
  },
  signOutButton: {
    backgroundColor: '#111827',
    borderRadius: 10,
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  signOutButtonPressed: {
    opacity: 0.85,
  },
  signOutButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
});
