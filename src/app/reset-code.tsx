import { StyleSheet } from 'react-native';
import { Redirect, useRouter } from 'expo-router';

import { AccountScreen } from '@/components/AccountScreen';
import { Banner } from '@/components/Banner';
import { CodeEntry } from '@/components/CodeEntry';
import { PillButton } from '@/components/PillButton';
import { ACCOUNT } from '@/constants/theme';
import { breakableEmail } from '@/content/account/validation';
import { PASSWORD_RESET_ENABLED } from '@/content/features';
import { useAuth } from '@/context/AuthContext';

/**
 * Forgot password, step 2: the 6-digit reset code. A right code signs in,
 * and the guard opens the new password screen (recoveryPending). It never
 * says whether the account exists: a wrong code reads the same either way.
 */
// Off until the email domain sends reset codes (PASSWORD_RESET_ENABLED):
// back to Log in.
export default function ResetCodeScreenRoute() {
  if (!PASSWORD_RESET_ENABLED) return <Redirect href="/log-in" />;
  return <ResetCodeScreen />;
}

function ResetCodeScreen() {
  const router = useRouter();
  const { pendingRecovery, verifyRecoveryCode, resendRecoveryCode } = useAuth();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/forgot-password'));

  if (!pendingRecovery) {
    return (
      <AccountScreen title="Check your email" back="/log-in">
        <Banner kind="info" message="There's no code waiting. Please ask for a new one." />
        <PillButton label="Forgot password" onPress={() => router.replace('/forgot-password')} style={styles.button} />
      </AccountScreen>
    );
  }

  return (
    <AccountScreen
      title="Check your email"
      // Never says a code was sent for sure: that would reveal the account.
      subtitle={`If there's an account for ${breakableEmail(pendingRecovery.email)}, we've sent it a 6-digit code.`}
      back="/forgot-password"
    >
      <CodeEntry
        email={pendingRecovery.email}
        codeSentAt={pendingRecovery.codeSentAt}
        verify={verifyRecoveryCode}
        resend={resendRecoveryCode}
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
