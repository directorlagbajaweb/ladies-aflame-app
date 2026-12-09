import { useRef, useState } from 'react';
import { StyleSheet, Text, View, type TextInputInstance } from 'react-native';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';

import { AccountScreen } from '@/components/AccountScreen';
import { Banner } from '@/components/Banner';
import { PillButton } from '@/components/PillButton';
import { TextField } from '@/components/TextField';
import { TextLink } from '@/components/TextLink';
import { ACCOUNT, COLORS, TYPE_ROLES } from '@/constants/theme';
import { DELETE_MESSAGES } from '@/content/account/deleteAccount';
import { PROBLEMS, type AuthProblem } from '@/content/account/errors';
import {
  checkEmail,
  checkName,
  checkPassword,
  EMAIL_MAX,
  fieldState,
  NAME_MAX,
  PASSWORD_MIN,
} from '@/content/account/validation';
import { LEGAL_LINKS } from '@/content/legal';
import { useAuth } from '@/context/AuthContext';

type Field = 'name' | 'email' | 'password';

/**
 * Create your account: first name, email, password. After the flame on first
 * launch, and whenever someone is signed out and hasn't chosen "Maybe later".
 *
 * With Supabase's "Confirm email" off, signing up signs in at once and the
 * guard moves on to Welcome. With it on, the 6-digit code screen comes next.
 * Nothing typed here is logged; the password is never kept.
 */
export default function SignUpScreen() {
  const router = useRouter();
  const { configured, signUp, chooseMaybeLater, accountDeleted } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [focused, setFocused] = useState<Field | null>(null);
  const [touched, setTouched] = useState<Record<Field, boolean>>({ name: false, email: false, password: false });
  // Fields a submit found wrong: they keep the error, even while focused,
  // until the person types in them.
  const [flagged, setFlagged] = useState<Field[]>([]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<AuthProblem | null>(null);

  const nameRef = useRef<TextInputInstance>(null);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const checks = { name: checkName(name), email: checkEmail(email), password: checkPassword(password) };
  const values = { name, email, password };
  const stateOf = (field: Field) =>
    flagged.includes(field)
      ? 'invalid'
      : fieldState({ value: values[field], focused: focused === field, touched: touched[field], check: checks[field] });
  const change = (field: Field, set: (v: string) => void) => (value: string) => {
    set(value);
    setFlagged((f) => (f.includes(field) ? f.filter((x) => x !== field) : f));
  };
  const errorOf = (field: Field) => {
    const check = checks[field];
    return check.ok ? null : check.error;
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
    setTouched({ name: true, email: true, password: true });
    setFocused(null);
    const invalid = (['name', 'email', 'password'] as const).filter((f) => !checks[f].ok);
    setFlagged(invalid);
    const firstInvalid = invalid[0];
    if (firstInvalid) {
      ({ name: nameRef, email: emailRef, password: passwordRef })[firstInvalid].current?.focus();
      return;
    }
    if (!checks.name.ok || !checks.email.ok || !checks.password.ok) return;
    setProblem(null);
    setBusy(true);
    const result = await signUp({
      firstName: checks.name.value,
      email: checks.email.value,
      password: checks.password.value,
    });
    setBusy(false);
    if (!result.ok) {
      setProblem(result.problem);
      return;
    }
    // 'welcome': signed in, so the guard moves on by itself.
    if (result.next === 'code') router.push('/verify-email');
  };

  const openLink = (url: string) => {
    WebBrowser.openBrowserAsync(url).catch(() => {});
  };

  return (
    <AccountScreen title="Create your account" subtitle="Keep your streak safe on any phone.">
      {(!configured || problem || accountDeleted) && (
        <View style={styles.banners}>
          {accountDeleted && !problem && <Banner kind="success" message={DELETE_MESSAGES.deleted} />}
          {!configured && <Banner kind="error" message={PROBLEMS.notConfigured} />}
          {problem && (
            <Banner
              kind={problem.kind === 'offline' ? 'offline' : 'error'}
              message={problem.message}
              action={problem.action === 'logIn' ? { label: 'Log in', onPress: () => router.push('/log-in') } : undefined}
            />
          )}
        </View>
      )}

      <View style={styles.fields}>
        <TextField
          ref={nameRef}
          label="First name"
          value={name}
          onChangeText={change('name', setName)}
          state={stateOf('name')}
          error={errorOf('name')}
          {...focusProps('name')}
          maxLength={NAME_MAX}
          autoCapitalize="words"
          autoCorrect={false}
          autoComplete="given-name"
          textContentType="givenName"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => emailRef.current?.focus()}
          editable={!busy}
        />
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
          textContentType="emailAddress"
          keyboardType="email-address"
          inputMode="email"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
          editable={!busy}
        />
        <TextField
          ref={passwordRef}
          label="Password"
          password
          hint={`At least ${PASSWORD_MIN} characters.`}
          value={password}
          onChangeText={change('password', setPassword)}
          state={stateOf('password')}
          error={errorOf('password')}
          {...focusProps('password')}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="go"
          onSubmitEditing={submit}
          editable={!busy}
        />
      </View>

      {/* One sentence with the two links inside it. Screen readers find them
          as links (the rotor on iOS, the links menu on Android). */}
      <Text style={styles.consent}>
        By creating an account you confirm you&apos;re 18 or older and agree to our{' '}
        <Text
          style={styles.inlineLink}
          accessibilityRole="link"
          onPress={() => openLink(LEGAL_LINKS.terms)}
          suppressHighlighting={false}
        >
          Terms
        </Text>{' '}
        and{' '}
        <Text
          style={styles.inlineLink}
          accessibilityRole="link"
          onPress={() => openLink(LEGAL_LINKS.privacy)}
          suppressHighlighting={false}
        >
          Privacy Policy
        </Text>
        .
      </Text>

      <PillButton
        label="Create account"
        onPress={submit}
        loading={busy}
        disabled={!configured}
        style={styles.button}
      />

      {/* Kept free for "or" and Continue with Apple / Google later
          (RELEASE-CHECKLIST.md, Accounts). */}
      <View style={styles.socialSlot} />

      <View style={styles.links}>
        <TextLink
          prefix="Already have an account?"
          label="Log in"
          onPress={() => router.push('/log-in')}
          disabled={busy}
        />
        <TextLink
          label="Maybe later"
          small
          accessibilityHint="Opens the app without an account."
          onPress={chooseMaybeLater}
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
  fields: {
    gap: ACCOUNT.fieldGap,
  },
  consent: {
    ...TYPE_ROLES.bodySmall,
    marginTop: ACCOUNT.consentTop,
    color: COLORS.inkMuted,
    textAlign: 'center',
  },
  inlineLink: {
    ...TYPE_ROLES.label,
    fontSize: TYPE_ROLES.bodySmall.fontSize,
    lineHeight: TYPE_ROLES.bodySmall.lineHeight,
    color: COLORS.accentOnLight,
    textDecorationLine: 'underline',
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
