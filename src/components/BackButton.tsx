import { Pressable, StyleSheet } from 'react-native';
import { useRouter, type Href } from 'expo-router';

import { Icon } from '@/components/Icon';
import { BACK_BUTTON, COLORS } from '@/constants/theme';

type Props = {
  /** Where to go when there is nothing to go back to, e.g. after a deep link. */
  fallback: Href;
};

/** 44px back arrow for the top-left of screens outside the tabs. */
export function BackButton({ fallback }: Props) {
  const router = useRouter();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back"
      style={styles.button}
      onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback))}
    >
      <Icon name="back" size={BACK_BUTTON.iconSize} color={COLORS.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: BACK_BUTTON.size,
    height: BACK_BUTTON.size,
    // Lines the arrow up with the screen's side padding.
    marginLeft: -(BACK_BUTTON.size - BACK_BUTTON.iconSize) / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
