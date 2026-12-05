import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AccountScreen } from '@/components/AccountScreen';
import { PillButton } from '@/components/PillButton';
import { TextLink } from '@/components/TextLink';
import { ACCOUNT, COLORS, TYPE_ROLES } from '@/constants/theme';

// PLACEHOLDER until step 23d, which adds the form (email, password with
// "Forgot password?" right-aligned under it, in accentOnLight) in this card.
export default function LogInScreen() {
  const router = useRouter();
  const backToSignUp = () => (router.canGoBack() ? router.back() : router.replace('/sign-up'));
  return (
    <AccountScreen title="Welcome back" subtitle="Log in to continue." back="/sign-up">
      <Text style={styles.text}>Logging in is coming in the next update.</Text>
      <PillButton label="Back to sign up" onPress={backToSignUp} style={styles.button} />
      {/* Kept free for "or" and Continue with Apple / Google later
          (RELEASE-CHECKLIST.md, Accounts). */}
      <View style={styles.socialSlot} />
      <View style={styles.links}>
        <TextLink prefix="New here?" label="Create account" onPress={backToSignUp} />
      </View>
    </AccountScreen>
  );
}

const styles = StyleSheet.create({
  text: {
    ...TYPE_ROLES.body,
    color: COLORS.ink,
    textAlign: 'center',
  },
  button: {
    marginTop: ACCOUNT.buttonTop,
  },
  socialSlot: {
    height: ACCOUNT.socialSlot,
  },
  links: {
    marginTop: ACCOUNT.linksTop,
    alignItems: 'center',
  },
});
