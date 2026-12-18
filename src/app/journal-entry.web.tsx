import { Redirect } from 'expo-router';

// Web only: the journal is saved only on a phone, so /journal-entry goes to
// Home, like /journal (src/app/(tabs)/journal.web.tsx). iOS and Android use
// journal-entry.tsx.
export default function JournalEntryWeb() {
  return <Redirect href="/" />;
}
