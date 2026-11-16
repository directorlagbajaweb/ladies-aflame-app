import { useRouter } from 'expo-router';

import { MessageScreen } from '@/components/MessageScreen';

// Shown for any address that matches no screen, e.g. /nothing. It sits in the
// root stack, outside the tabs, so there is no tab bar. A Bible address with a
// valid shape but a wrong book or chapter still opens the reading or chapter
// screen, which shows its own "Chapter not found".
export default function NotFoundScreen() {
  const router = useRouter();
  return (
    <MessageScreen
      title="This page isn't here"
      primary={{ label: 'Go to Home', onPress: () => router.replace('/') }}
    />
  );
}
