import { StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';

import { AccountScreen } from '@/components/AccountScreen';
import { PillButton } from '@/components/PillButton';
import { ACCOUNT, COLORS, TYPE_ROLES } from '@/constants/theme';

// PLACEHOLDER until step 23d, which adds the real Log in form.
export default function LogInScreen() {
  const router = useRouter();
  return (
    <AccountScreen title="Log in" back="/sign-up">
      <Text style={styles.text}>Logging in is coming in the next update.</Text>
      <PillButton
        label="Back to sign up"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/sign-up'))}
        style={styles.button}
      />
    </AccountScreen>
  );
}

const styles = StyleSheet.create({
  text: {
    ...TYPE_ROLES.body,
    color: COLORS.text,
  },
  button: {
    marginTop: ACCOUNT.buttonTop,
  },
});
