import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, type TextInputInstance } from 'react-native';

import { Banner } from '@/components/Banner';
import { CodeInput } from '@/components/CodeInput';
import { PillButton } from '@/components/PillButton';
import { TextLink } from '@/components/TextLink';
import { ACCOUNT, COLORS, TYPE_ROLES } from '@/constants/theme';
import type { AuthProblem } from '@/content/account/errors';
import { resendAccessibilityLabel, resendLabel, resendSecondsLeft } from '@/content/account/resendTimer';
import { breakableEmail, isCompleteCode } from '@/content/account/validation';

type Result = { ok: true } | { ok: false; problem: AuthProblem };

type Props = {
  email: string;
  /** When the last code was sent (ms): the resend countdown runs from it. */
  codeSentAt: number;
  /** Checks the code. A right one signs in, and the guard moves on. */
  verify: (code: string) => Promise<Result>;
  resend: () => Promise<Result>;
  /** "Wrong email? Change it". */
  onChangeEmail: () => void;
};

/**
 * The 6-digit code from an email, inside an AccountScreen: the six boxes
 * (six digits check the code by themselves), Confirm, "Resend code" with its
 * countdown, and "Wrong email? Change it". Used for the sign-up code and the
 * password reset code.
 */
export function CodeEntry({ email, codeSentAt, verify, resend, onChangeEmail }: Props) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [problem, setProblem] = useState<AuthProblem | null>(null);
  const [sentAgain, setSentAgain] = useState(false);
  // Supabase may ask for a longer wait than the countdown (its own limit).
  const [blockedUntil, setBlockedUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const input = useRef<TextInputInstance>(null);

  const secondsLeft = Math.max(
    resendSecondsLeft(codeSentAt, now),
    Math.max(0, Math.ceil((blockedUntil - now) / 1000))
  );

  // Ticks once a second while the countdown runs.
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [secondsLeft]);

  const check = async (value: string) => {
    if (busy || !isCompleteCode(value)) return;
    setBusy(true);
    setProblem(null);
    setSentAgain(false);
    const result = await verify(value);
    // A right code: the guard moves on and this screen goes.
    if (!result.ok) {
      setBusy(false);
      setProblem(result.problem);
      input.current?.focus();
    }
  };

  const sendAgain = async () => {
    if (resending || secondsLeft > 0) return;
    setResending(true);
    setProblem(null);
    setSentAgain(false);
    const result = await resend();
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
    <>
      {(problem || sentAgain) && (
        <View style={styles.banner}>
          {problem ? (
            <Banner
              kind={problem.kind === 'offline' ? 'offline' : 'error'}
              message={problem.message}
              action={
                problem.action === 'resend' && secondsLeft === 0
                  ? { label: 'Send a new code', onPress: sendAgain }
                  : undefined
              }
            />
          ) : (
            <Banner kind="success" message={`We sent a new code to ${breakableEmail(email)}.`} />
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
        onComplete={check}
        invalid={codeRejected}
        editable={!busy}
        autoFocus
      />
      <Text style={styles.note}>The code works for 10 minutes.</Text>

      <PillButton
        label="Confirm"
        onPress={() => check(code)}
        loading={busy}
        disabled={!isCompleteCode(code)}
        style={styles.button}
      />

      <View style={styles.links}>
        <TextLink
          label={resendLabel(secondsLeft)}
          accessibilityLabel={resendAccessibilityLabel(secondsLeft)}
          onPress={sendAgain}
          disabled={secondsLeft > 0 || resending || busy}
        />
        <TextLink prefix="Wrong email?" label="Change it" onPress={onChangeEmail} disabled={busy} />
      </View>
    </>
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
