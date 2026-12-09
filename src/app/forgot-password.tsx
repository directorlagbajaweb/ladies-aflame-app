import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';

import { AccountScreen } from '@/components/AccountScreen';
import { Banner } from '@/components/Banner';
import { PillButton } from '@/components/PillButton';
import { TextField } from '@/components/TextField';
import { TextLink } from '@/components/TextLink';
import { ACCOUNT } from '@/constants/theme';
import { PROBLEMS, type AuthProblem } from '@/content/account/errors';
import { checkEmail, EMAIL_MAX, fieldState } from '@/content/account/validation';
import { PASSWORD_RESET_ENABLED } from '@/content/features';
import { useAuth } from '@/context/AuthContext';

/**
 * Forgot password, step 1: the email. "Send code" asks Supabase for a reset
 * code and opens the code screen, which never says whether an account
 * exists (resetRequestResult).
 */
// Off until the email domain sends reset codes (PASSWORD_RESET_ENABLED):
// back to Log in.
export default function ForgotPasswordScreenRoute() {
  if (!PASSWORD_RESET_ENABLED) return <Redirect href="/log-in" />;
  return <ForgotPasswordScreen />;
}

function ForgotPasswordScreen() {
  const router = useRouter();
  const { configured, requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [focused, setFocused] = useState(false);
  const [touched, setTouched] = useState(false);
  const [flagged, setFlagged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<AuthProblem | null>(null);

  const check = checkEmail(email);
  const state = flagged ? 'invalid' : fieldState({ value: email, focused, touched, check });

  const submit = async () => {
    if (busy) return;
    setTouched(true);
    if (!check.ok) {
      setFlagged(true);
      return;
    }
    setProblem(null);
    setBusy(true);
    const result = await requestPasswordReset(check.value);
    setBusy(false);
    if (result.sent) router.push('/reset-code');
    else setProblem(result.problem);
  };

  return (
    <AccountScreen
      title="Forgot password"
      subtitle="Enter your email and we'll send you a 6-digit code."
      back="/log-in"
    >
      {(!configured || problem) && (
        <View style={styles.banners}>
          {!configured && <Banner kind="error" message={PROBLEMS.notConfigured} />}
          {problem && <Banner kind={problem.kind === 'offline' ? 'offline' : 'error'} message={problem.message} />}
        </View>
      )}

      <TextField
        label="Email"
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          setFlagged(false);
        }}
        state={state}
        error={check.ok ? null : check.error}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          if (email) setTouched(true);
        }}
        maxLength={EMAIL_MAX}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        keyboardType="email-address"
        inputMode="email"
        returnKeyType="send"
        onSubmitEditing={submit}
        editable={!busy}
        autoFocus
      />

      <PillButton label="Send code" onPress={submit} loading={busy} disabled={!configured} style={styles.button} />

      <View style={styles.links}>
        <TextLink
          prefix="Remembered it?"
          label="Log in"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/log-in'))}
          disabled={busy}
        />
      </View>
    </AccountScreen>
  );
}

const styles = StyleSheet.create({
  banners: {
    gap: ACCOUNT.fieldGap,
    marginBottom: ACCOUNT.fieldGap,
  },
  button: {
    marginTop: ACCOUNT.buttonTop,
  },
  links: {
    marginTop: ACCOUNT.linksTop,
    alignItems: 'center',
  },
});
