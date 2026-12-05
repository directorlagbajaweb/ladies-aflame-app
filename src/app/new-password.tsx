import { useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';

import { AccountScreen } from '@/components/AccountScreen';
import { Banner } from '@/components/Banner';
import { PillButton } from '@/components/PillButton';
import { TextField } from '@/components/TextField';
import { TextLink } from '@/components/TextLink';
import { ACCOUNT } from '@/constants/theme';
import type { AuthProblem } from '@/content/account/errors';
import { checkNewPassword, fieldState, PASSWORD_MIN } from '@/content/account/validation';
import { useAuth } from '@/context/AuthContext';

type Field = 'password' | 'confirm';

/**
 * Forgot password, step 3, shown by the guard once the reset code signed in:
 * the new password twice. Saving it signs out every other phone, and Home
 * says "Password changed". Cancel signs out here and goes back to Log in.
 */
export default function NewPasswordScreen() {
  const { setNewPassword, cancelRecovery } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [focused, setFocused] = useState<Field | null>(null);
  const [touched, setTouched] = useState<Record<Field, boolean>>({ password: false, confirm: false });
  const [flagged, setFlagged] = useState<Field[]>([]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<AuthProblem | null>(null);
  const confirmRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const checks = checkNewPassword(password, confirm);
  const values = { password, confirm };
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
    setTouched({ password: true, confirm: true });
    setFocused(null);
    const invalid = (['password', 'confirm'] as const).filter((f) => !checks[f].ok);
    setFlagged(invalid);
    if (invalid[0]) {
      ({ password: passwordRef, confirm: confirmRef })[invalid[0]].current?.focus();
      return;
    }
    if (!checks.password.ok) return;
    setProblem(null);
    setBusy(true);
    const result = await setNewPassword(checks.password.value);
    // Saved: the guard opens Home, with "Password changed".
    if (!result.ok) {
      setBusy(false);
      setProblem(result.problem);
    }
  };

  const startOver = async () => {
    setBusy(true);
    await cancelRecovery();
  };

  return (
    <AccountScreen title="Choose a new password" subtitle="You'll use it to log in from now on.">
      {problem && (
        <View style={styles.banners}>
          <Banner
            kind={problem.kind === 'offline' ? 'offline' : 'error'}
            message={problem.message}
            action={problem.action === 'startOver' ? { label: 'Start again', onPress: startOver } : undefined}
          />
        </View>
      )}

      <View style={styles.fields}>
        <TextField
          ref={passwordRef}
          label="New password"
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
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => confirmRef.current?.focus()}
          editable={!busy}
          autoFocus
        />
        <TextField
          ref={confirmRef}
          label="Confirm new password"
          password
          value={confirm}
          onChangeText={change('confirm', setConfirm)}
          state={stateOf('confirm')}
          error={errorOf('confirm')}
          {...focusProps('confirm')}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="done"
          onSubmitEditing={submit}
          editable={!busy}
        />
      </View>

      <PillButton label="Save password" onPress={submit} loading={busy} style={styles.button} />

      <View style={styles.links}>
        <TextLink
          label="Cancel"
          small
          accessibilityHint="Keeps your old password and goes back to Log in."
          onPress={startOver}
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
  button: {
    marginTop: ACCOUNT.buttonTop,
  },
  links: {
    marginTop: ACCOUNT.linksTop,
    alignItems: 'center',
  },
});
