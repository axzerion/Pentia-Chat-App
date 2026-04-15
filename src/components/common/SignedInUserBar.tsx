import React from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../../contexts/ThemeContext';
import { spacing } from '../../theme';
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
  const { mode, setMode, theme } = useAppTheme();
  const displayName = getDisplayName(user);
  const avatarUrl = user.avatarUrl?.trim();

  const handleOpenThemeSettings = (): void => {
    Alert.alert('Appearance', 'Choose app theme.', [
      {
        text: 'Light',
        onPress: () => setMode('light'),
      },
      {
        text: 'Dark',
        onPress: () => setMode('dark'),
      },
      {
        text: 'Cancel',
        style: 'cancel',
      },
    ]);
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
        },
      ]}
    >
      <View style={styles.userInfo}>
        {avatarUrl ? (
          <Image source={{ uri: avatarUrl }} style={styles.avatar} />
        ) : (
          <View
            style={[
              styles.avatar,
              styles.avatarFallback,
              { backgroundColor: theme.colors.surfaceMuted },
            ]}
          >
            <Text
              style={[styles.avatarFallbackText, { color: theme.colors.textMuted }]}
            >
              {getAvatarFallback(user)}
            </Text>
          </View>
        )}

        <View style={styles.textContainer}>
          <Text style={[styles.label, { color: theme.colors.textMuted }]}>
            Signed in as
          </Text>
          <Text
            numberOfLines={1}
            style={[styles.displayName, { color: theme.colors.text }]}
          >
            {displayName}
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        <Pressable
          accessibilityLabel={`Open appearance settings. Current mode: ${mode}.`}
          accessibilityRole="button"
          onPress={handleOpenThemeSettings}
          style={({ pressed }) => [
            styles.settingsButton,
            {
              backgroundColor: theme.colors.surfaceMuted,
              borderColor: theme.colors.border,
            },
            pressed ? styles.settingsButtonPressed : null,
          ]}
        >
          <Text style={[styles.settingsButtonText, { color: theme.colors.text }]}>
            ⚙
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={onSignOut}
          style={({ pressed }) => [
            styles.signOutButton,
            { backgroundColor: theme.colors.text },
            pressed ? styles.signOutButtonPressed : null,
          ]}
        >
          <Text
            style={[styles.signOutButtonText, { color: theme.colors.surface }]}
          >
            Sign Out
          </Text>
        </Pressable>
      </View>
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
  actions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  label: {
    fontSize: 12,
    marginBottom: 2,
  },
  displayName: {
    fontSize: 14,
    fontWeight: '600',
  },
  settingsButton: {
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  settingsButtonPressed: {
    opacity: 0.85,
  },
  settingsButtonText: {
    fontSize: 18,
    lineHeight: 18,
  },
  signOutButton: {
    borderRadius: 10,
    justifyContent: 'center',
    minHeight: 36,
    paddingHorizontal: 14,
  },
  signOutButtonPressed: {
    opacity: 0.85,
  },
  signOutButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
