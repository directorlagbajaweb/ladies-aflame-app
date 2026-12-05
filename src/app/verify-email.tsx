import { StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';

import { AccountScreen } from '@/components/AccountScreen';
import { Banner } from '@/components/Banner';
import { CodeEntry } from '@/components/CodeEntry';
import { PillButton } from '@/components/PillButton';
import { ACCOUNT } from '@/constants/theme';
import { breakableEmail } from '@/content/account/validation';
import { useAuth } from '@/context/AuthContext';

/**
 * The 6-digit code from the sign-up email (only with Supabase's "Confirm
 * email" on), also opened by Log in for an email that was never confirmed.
 * A right code signs in, and the guard moves on to Welcome. "Wrong email?
 * Change it" goes back to the form, filled in.
 */
export default function VerifyEmailScreen() {
  const router = useRouter();
  const { pendingSignUp, verifySignUpCode, resendSignUpCode } = useAuth();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/sign-up'));

  if (!pendingSignUp) {
    // Opened with no sign-up waiting (after the app was closed, say).
    return (
      <AccountScreen title="Check your email" back="/sign-up">
        <Banner kind="info" message="There's no code waiting. Please sign up again." />
        <PillButton label="Back to sign up" onPress={goBack} style={styles.button} />
      </AccountScreen>
    );
  }

  return (
    <AccountScreen
      title="Check your email"
      subtitle={`Enter the 6-digit code we sent to ${breakableEmail(pendingSignUp.email)}.`}
      back="/sign-up"
    >
      <CodeEntry
        email={pendingSignUp.email}
        codeSentAt={pendingSignUp.codeSentAt}
        verify={verifySignUpCode}
        resend={resendSignUpCode}
        onChangeEmail={goBack}
      />
    </AccountScreen>
  );
}

const styles = StyleSheet.create({
  button: {
    marginTop: ACCOUNT.buttonTop,
  },
});
