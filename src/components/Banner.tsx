import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { ACCOUNT, COLORS, RADIUS, TAP_TARGET, TYPE_ROLES } from '@/constants/theme';

export type BannerKind = 'error' | 'offline' | 'info' | 'success';

type Props = {
  kind: BannerKind;
  message: string;
  /** A text button after the message ("Log in instead", "Send a new code"). */
  action?: { label: string; onPress: () => void };
};

const LOOK: Record<BannerKind, { icon: IconName; color: string }> = {
  error: { icon: 'alert', color: COLORS.error },
  offline: { icon: 'wifiOff', color: COLORS.muted },
  info: { icon: 'mail', color: COLORS.blush },
  success: { icon: 'check', color: COLORS.success },
};

/**
 * A message above a form: an icon, white text on the card colour, and an edge
 * in the kind's colour. Screen readers announce it when it appears.
 */
export function Banner({ kind, message, action }: Props) {
  const look = LOOK[kind];
  return (
    <View
      style={[styles.banner, { borderColor: look.color }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <View style={styles.icon}>
        <Icon name={look.icon} size={ACCOUNT.bannerIconSize} color={look.color} />
      </View>
      <View style={styles.body}>
        <Text style={styles.message}>{message}</Text>
        {action && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={action.label}
            onPress={action.onPress}
            style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}
          >
            <Text style={styles.actionText}>{action.label}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    padding: ACCOUNT.bannerPadding,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: ACCOUNT.bannerGap,
    borderRadius: RADIUS.card,
    borderWidth: ACCOUNT.bannerBorder,
    backgroundColor: COLORS.surface,
  },
  icon: {
    marginTop: (TYPE_ROLES.body.lineHeight - ACCOUNT.bannerIconSize) / 2,
  },
  body: {
    flex: 1,
    alignItems: 'flex-start',
  },
  message: {
    ...TYPE_ROLES.body,
    color: COLORS.text,
  },
  action: {
    minHeight: TAP_TARGET,
    marginLeft: -ACCOUNT.linkPaddingX,
    paddingHorizontal: ACCOUNT.linkPaddingX,
    justifyContent: 'center',
    borderRadius: RADIUS.pill,
  },
  actionPressed: {
    backgroundColor: COLORS.raised,
  },
  actionText: {
    ...TYPE_ROLES.label,
    color: COLORS.accent,
  },
});
