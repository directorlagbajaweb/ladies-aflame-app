import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, type TextInputInstance } from 'react-native';
import { useRouter } from 'expo-router';

import { AccountScreen } from '@/components/AccountScreen';
import { Banner } from '@/components/Banner';
import { CodeInput } from '@/components/CodeInput';
import { PillButton } from '@/components/PillButton';
import { TextLink } from '@/components/TextLink';
import { ACCOUNT, COLORS, TYPE_ROLES } from '@/constants/theme';
import type { AuthProblem } from '@/content/account/errors';
import { resendAccessibilityLabel, resendLabel, resendSecondsLeft } from '@/content/account/resendTimer';
import { breakableEmail, isCompleteCode } from '@/content/account/validation';
import { useAuth } from '@/context/AuthContext';

/**
 * The 6-digit code from the sign-up email (only with Supabase's "Confirm
 * email" on). Six digits check the code by themselves; a right code signs in,
 * and the guard moves on to Welcome. "Resend code" waits RESEND_GAP_SECONDS
 * after each code. "Wrong email? Change it" goes back to the form, filled in.
 */
export default function VerifyEmailScreen() {
  const router = useRouter();
  const { pendingSignUp, verifySignUpCode, resendSignUpCode } = useAuth();

  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [problem, setProblem] = useState<AuthProblem | null>(null);
  const [sentAgain, setSentAgain] = useState(false);
  // Supabase may ask for a longer wait than the countdown (its own limit).
  const [blockedUntil, setBlockedUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const input = useRef<TextInputInstance>(null);

  const sentAt = pendingSignUp?.codeSentAt ?? null;
  const secondsLeft = Math.max(
    resendSecondsLeft(sentAt, now),
    Math.max(0, Math.ceil((blockedUntil - now) / 1000))
  );

  // Ticks once a second while the countdown runs.
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [secondsLeft]);

  const goBackToForm = () => (router.canGoBack() ? router.back() : router.replace('/sign-up'));

  if (!pendingSignUp) {
    // Opened with no sign-up waiting (after the app was closed, say).
    return (
      <AccountScreen title="Check your email" back="/sign-up">
        <Banner kind="info" message="There's no code waiting. Please sign up again." />
        <PillButton label="Back to sign up" onPress={goBackToForm} style={styles.button} />
      </AccountScreen>
    );
  }

  const verify = async (value: string) => {
    if (busy || !isCompleteCode(value)) return;
    setBusy(true);
    setProblem(null);
    setSentAgain(false);
    const result = await verifySignUpCode(value);
    // A right code: the guard moves on to Welcome and this screen goes.
    if (!result.ok) {
      setBusy(false);
      setProblem(result.problem);
      input.current?.focus();
    }
  };

  const resend = async () => {
    if (resending || secondsLeft > 0) return;
    setResending(true);
    setProblem(null);
    setSentAgain(false);
    const result = await resendSignUpCode();
    setResending(false);
    setNow(Date.now());
    if (result.ok) {
      setCode('');
      setSentAgain(true);
      input.current?.focus();
      return;
    }
    if (result.problem.waitSeconds) setBlockedUntil(Date.now() + result.problem.waitSeconds * 1000);
    setProblem(result.problem);
  };

  const codeRejected = problem?.kind === 'wrongCode' || problem?.kind === 'expiredCode';

  return (
    <AccountScreen
      title="Check your email"
      subtitle={`Enter the 6-digit code we sent to ${breakableEmail(pendingSignUp.email)}.`}
      back="/sign-up"
    >
      {(problem || sentAgain) && (
        <View style={styles.banner}>
          {problem ? (
            <Banner
              kind={problem.kind === 'offline' ? 'offline' : 'error'}
              message={problem.message}
              action={
                problem.action === 'resend' && secondsLeft === 0
                  ? { label: 'Send a new code', onPress: resend }
                  : undefined
              }
            />
          ) : (
            <Banner kind="success" message={`We sent a new code to ${breakableEmail(pendingSignUp.email)}.`} />
          )}
        </View>
      )}

      <CodeInput
        ref={input}
        value={code}
        onChange={(value) => {
          setCode(value);
          if (codeRejected) setProblem(null);
        }}
        onComplete={verify}
        invalid={codeRejected}
        editable={!busy}
        autoFocus
      />
      <Text style={styles.note}>The code works for 10 minutes.</Text>

      <PillButton
        label="Confirm"
        onPress={() => verify(code)}
        loading={busy}
        disabled={!isCompleteCode(code)}
        style={styles.button}
      />

      <View style={styles.links}>
        <TextLink
          label={resendLabel(secondsLeft)}
          accessibilityLabel={resendAccessibilityLabel(secondsLeft)}
          onPress={resend}
          disabled={secondsLeft > 0 || resending || busy}
        />
        <TextLink prefix="Wrong email?" label="Change it" onPress={goBackToForm} disabled={busy} />
      </View>
    </AccountScreen>
  );
}

const styles = StyleSheet.create({
  banner: {
    marginBottom: ACCOUNT.codeTop,
  },
  note: {
    ...TYPE_ROLES.bodySmall,
    marginTop: ACCOUNT.messageGap,
    color: COLORS.inkMuted,
    textAlign: 'center',
  },
  button: {
    marginTop: ACCOUNT.buttonTop,
  },
  links: {
    marginTop: ACCOUNT.linksTop,
    alignItems: 'center',
  },
});
