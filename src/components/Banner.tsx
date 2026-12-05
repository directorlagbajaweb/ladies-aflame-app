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

// On the account screens' white card. `edge` colours the edge and the icon.
const LOOK: Record<BannerKind, { icon: IconName; edge: string }> = {
  error: { icon: 'alert', edge: COLORS.errorOnLight },
  offline: { icon: 'wifiOff', edge: COLORS.inkMuted },
  info: { icon: 'mail', edge: COLORS.accentOnLight },
  success: { icon: 'check', edge: COLORS.successOnLight },
};

/**
 * A message above a form, inside the white account card: an icon, ink text,
 * and an edge in the kind's colour. Screen readers announce it when it appears.
 */
export function Banner({ kind, message, action }: Props) {
  const look = LOOK[kind];
  return (
    <View
      style={[styles.banner, { borderColor: look.edge }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <View style={styles.icon}>
        <Icon name={look.icon} size={ACCOUNT.bannerIconSize} color={look.edge} />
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
    backgroundColor: COLORS.white,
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
    color: COLORS.ink,
  },
  action: {
    minHeight: TAP_TARGET,
    marginLeft: -ACCOUNT.linkPaddingX,
    paddingHorizontal: ACCOUNT.linkPaddingX,
    justifyContent: 'center',
    borderRadius: RADIUS.pill,
  },
  actionPressed: {
    backgroundColor: COLORS.whitePressed,
  },
  actionText: {
    ...TYPE_ROLES.label,
    color: COLORS.accentOnLight,
  },
});
