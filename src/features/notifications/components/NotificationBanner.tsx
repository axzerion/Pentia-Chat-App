import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../../../shared/theme';
import { spacing } from '../../../shared/theme';

interface NotificationBannerProps {
  title: string;
  body: string;
  onPress(): void;
  onDismiss(): void;
}

// Shows a temporary in-app banner for foreground notifications.
export function NotificationBanner({
  title,
  body,
  onPress,
  onDismiss,
}: NotificationBannerProps): React.JSX.Element {
  const { theme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const styles = createStyles(theme.colors, insets.top);

  return (
    <View pointerEvents="box-none" style={styles.overlay}>
      <View style={styles.banner}>
        <Pressable
          accessibilityRole="button"
          onPress={onPress}
          style={({ pressed }) => [
            styles.contentButton,
            pressed ? styles.contentButtonPressed : null,
          ]}
        >
          <Text numberOfLines={1} style={styles.title}>
            {title}
          </Text>
          <Text numberOfLines={2} style={styles.body}>
            {body}
          </Text>
        </Pressable>

        <Pressable
          accessibilityLabel="Dismiss notification"
          accessibilityRole="button"
          onPress={onDismiss}
          style={({ pressed }) => [
            styles.dismissButton,
            pressed ? styles.dismissButtonPressed : null,
          ]}
        >
          <Text style={styles.dismissText}>x</Text>
        </Pressable>
      </View>
    </View>
  );
}

function createStyles(
  colors: {
    background: string;
    border: string;
    primary: string;
    surface: string;
    text: string;
    textMuted: string;
  },
  safeAreaTop: number,
) {
  return StyleSheet.create({
    overlay: {
      left: 0,
      paddingHorizontal: 16,
      position: 'absolute',
      right: 0,
      top: safeAreaTop + 12,
      zIndex: 1000,
    },
    banner: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: 18,
      borderWidth: 1,
      elevation: 8,
      flexDirection: 'row',
      shadowColor: '#000000',
      shadowOffset: {
        width: 0,
        height: 10,
      },
      shadowOpacity: 0.18,
      shadowRadius: 20,
    },
    contentButton: {
      borderLeftColor: colors.primary,
      borderLeftWidth: 4,
      flex: 1,
      paddingHorizontal: 16,
      paddingVertical: 14,
    },
    contentButtonPressed: {
      opacity: 0.85,
    },
    title: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
      marginBottom: 4,
    },
    body: {
      color: colors.textMuted,
      fontSize: 13,
      lineHeight: 18,
    },
    dismissButton: {
      alignItems: 'center',
      alignSelf: 'stretch',
      justifyContent: 'center',
      minHeight: 56,
      paddingHorizontal: spacing.sm + 4,
    },
    dismissButtonPressed: {
      opacity: 0.7,
    },
    dismissText: {
      color: colors.textMuted,
      fontSize: 20,
      fontWeight: '600',
      lineHeight: 20,
    },
  });
}
