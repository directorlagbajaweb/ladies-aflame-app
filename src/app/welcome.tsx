import { StyleSheet, Text, View } from 'react-native';

import { AccountScreen } from '@/components/AccountScreen';
import { Avatar } from '@/components/Avatar';
import { PillButton } from '@/components/PillButton';
import { ACCOUNT, COLORS, TYPE_ROLES } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';

/**
 * Once, straight after signing up, on the account card: the person's initial
 * and "Welcome, Grace". Continue opens Home (the guard moves on when
 * finishWelcome runs).
 */
export default function WelcomeScreen() {
  const { firstName, finishWelcome } = useAuth();

  return (
    <AccountScreen
      title={firstName ? `Welcome, ${firstName}` : 'Welcome'}
      subtitle="Your account is ready."
      badge={<Avatar name={firstName} size={ACCOUNT.welcomeAvatar} />}
    >
      <View style={styles.body}>
        <Text style={styles.text}>Your streak now follows you to any phone you sign in on.</Text>
        <Text style={styles.text}>Your journal stays private, only on this phone.</Text>
      </View>
      <PillButton label="Continue" onPress={finishWelcome} style={styles.button} />
    </AccountScreen>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: ACCOUNT.welcomeGap,
  },
  text: {
    ...TYPE_ROLES.body,
    color: COLORS.ink,
    textAlign: 'center',
  },
  button: {
    marginTop: ACCOUNT.buttonTop,
  },
});
