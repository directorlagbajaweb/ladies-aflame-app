import { Redirect } from 'expo-router';

// Web only: the journal is saved only on a phone, so there is no Journal tab
// on web (see visibleTabs in src/components/tabs.ts), and /journal goes to
// Home. iOS and Android use journal.tsx.
export default function JournalWeb() {
  return <Redirect href="/" />;
}
