// TEMP DEV: remove before release (see RELEASE-CHECKLIST.md), with src/dev/Gallery.tsx.
import type { ComponentType } from 'react';
import { Redirect } from 'expo-router';

// Loaded only in development. In release builds __DEV__ is false, so Metro
// drops this require: the gallery's code and text are not in the bundle, and
// the route just goes to Home.
const Gallery: ComponentType | null = __DEV__ ? require('../dev/Gallery').Gallery : null;

export default function DevGalleryScreen() {
  return Gallery ? <Gallery /> : <Redirect href="/" />;
}
