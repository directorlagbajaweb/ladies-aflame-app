import { useRef, useState } from 'react';
import { Linking, StyleSheet, View, type TextInputInstance } from 'react-native';
import { useRouter } from 'expo-router';

import { AccountScreen } from '@/components/AccountScreen';
import { Banner } from '@/components/Banner';
import { PillButton } from '@/components/PillButton';
import { TextField } from '@/components/TextField';
import { TextLink } from '@/components/TextLink';
import { ACCOUNT } from '@/constants/theme';
import { PROBLEMS, SIGNED_OUT_ELSEWHERE, type AuthProblem } from '@/content/account/errors';
import { PASSWORD_HELP, PASSWORD_HELP_MAILTO, PASSWORD_HELP_TEXT } from '@/content/account/passwordHelp';
import { checkEmail, EMAIL_MAX, fieldState, type Check } from '@/content/account/validation';
import { PASSWORD_RESET_ENABLED } from '@/content/features';
import { useAuth } from '@/context/AuthContext';

type Field = 'email' | 'password';

// Log in only asks for something typed: the password's rules are for new ones.
const checkEntered = (value: string): Check =>
  value ? { ok: true, value } : { ok: false, error: 'Please enter your password.' };

/**
 * Log in with email and password. A right one signs in, and the guard opens
 * Home (the name comes from the profile). An email that was never confirmed
 * gets a new code and the code screen. Opens with a note when the session
 * ended by itself. Nothing typed is logged; the password is never kept.
 */
export default function LogInScreen() {
  const router = useRouter();
  const { configured, logIn, signedOutElsewhere } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [focused, setFocused] = useState<Field | null>(null);
  const [touched, setTouched] = useState<Record<Field, boolean>>({ email: false, password: false });
  // Fields a submit found wrong keep their error until typed in.
  const [flagged, setFlagged] = useState<Field[]>([]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<AuthProblem | null>(null);

  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const checks = { email: checkEmail(email), password: checkEntered(password) };
  const values = { email, password };
  const stateOf = (field: Field) =>
    flagged.includes(field)
      ? 'invalid'
      : fieldState({ value: values[field], focused: focused === field, touched: touched[field], check: checks[field] });
  const errorOf = (field: Field) => {
    const check = checks[field];
    return check.ok ? null : check.error;
  };
  const change = (field: Field, set: (v: string) => void) => (value: string) => {
    set(value);
    setFlagged((f) => (f.includes(field) ? f.filter((x) => x !== field) : f));
    if (problem?.kind === 'wrongCredentials') setProblem(null);
  };
  const focusProps = (field: Field) => ({
    onFocus: () => setFocused(field),
    onBlur: () => {
      setFocused((f) => (f === field ? null : f));
      if (values[field]) setTouched((t) => ({ ...t, [field]: true }));
    },
  });

  const submit = async () => {
    if (busy) return;
    setTouched({ email: true, password: true });
    setFocused(null);
    const invalid = (['email', 'password'] as const).filter((f) => !checks[f].ok);
    setFlagged(invalid);
    if (invalid[0]) {
      ({ email: emailRef, password: passwordRef })[invalid[0]].current?.focus();
      return;
    }
    if (!checks.email.ok || !checks.password.ok) return;
    setProblem(null);
    setBusy(true);
    const result = await logIn({ email: checks.email.value, password: checks.password.value });
    setBusy(false);
    // Signed in: the guard opens Home by itself.
    if (result.ok) return;
    if (result.next === 'code') {
      router.push('/verify-email');
      return;
    }
    setProblem(result.problem);
  };

  const toSignUp = () => (router.canGoBack() ? router.back() : router.replace('/sign-up'));

  return (
    <AccountScreen title="Welcome back" subtitle="Log in to continue." back="/sign-up">
      {(!configured || problem || signedOutElsewhere) && (
        <View style={styles.banners}>
          {!configured && <Banner kind="error" message={PROBLEMS.notConfigured} />}
          {signedOutElsewhere && !problem && <Banner kind="info" message={SIGNED_OUT_ELSEWHERE} />}
          {problem && <Banner kind={problem.kind === 'offline' ? 'offline' : 'error'} message={problem.message} />}
        </View>
      )}

      <View style={styles.fields}>
        <TextField
          ref={emailRef}
          label="Email"
          value={email}
          onChangeText={change('email', setEmail)}
          state={stateOf('email')}
          error={errorOf('email')}
          {...focusProps('email')}
          maxLength={EMAIL_MAX}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="username"
          keyboardType="email-address"
          inputMode="email"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
          editable={!busy}
        />
        <View>
          <TextField
            ref={passwordRef}
            label="Password"
            password
            value={password}
            onChangeText={change('password', setPassword)}
            state={stateOf('password')}
            error={errorOf('password')}
            {...focusProps('password')}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={submit}
            editable={!busy}
          />
          {PASSWORD_RESET_ENABLED ? (
            <TextLink
              label="Forgot password?"
              small
              onPress={() => router.push('/forgot-password')}
              disabled={busy}
              style={styles.forgot}
            />
          ) : (
            // Until the email domain sends reset codes: email the ministry.
            <TextLink
              prefix={PASSWORD_HELP.before}
              label={PASSWORD_HELP.link}
              suffix={PASSWORD_HELP.after}
              small
              role="link"
              accessibilityLabel={PASSWORD_HELP_TEXT}
              accessibilityHint="Opens your email app."
              onPress={() => {
                Linking.openURL(PASSWORD_HELP_MAILTO).catch(() => {});
              }}
              style={styles.help}
            />
          )}
        </View>
      </View>

      <PillButton label="Log in" onPress={submit} loading={busy} disabled={!configured} style={styles.button} />

      {/* Kept free for "or" and Continue with Apple / Google later
          (RELEASE-CHECKLIST.md, Accounts). */}
      <View style={styles.socialSlot} />

      <View style={styles.links}>
        <TextLink prefix="New here?" label="Create account" onPress={toSignUp} disabled={busy} />
      </View>
    </AccountScreen>
  );
}

const styles = StyleSheet.create({
  banners: {
    gap: ACCOUNT.fieldGap,
    marginBottom: ACCOUNT.fieldGap,
  },
  fields: {
    gap: ACCOUNT.fieldGap,
  },
  // Right-aligned under the password, its text lined up with the field's edge.
  forgot: {
    alignSelf: 'flex-end',
    marginRight: -ACCOUNT.linkPaddingX,
  },
  // A sentence, so it spans the card and wraps, centred.
  help: {
    marginHorizontal: -ACCOUNT.linkPaddingX,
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
