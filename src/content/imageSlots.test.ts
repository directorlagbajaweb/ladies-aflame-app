// Node built-ins, typed locally: the project has no @types/node (see bible.test.ts).
declare const __dirname: string;
const { existsSync } = require('fs') as { existsSync(path: string): boolean };
const { join } = require('path') as { join(...parts: string[]): string };

import { IMAGE_SLOT_NAMES, IMAGE_SLOTS } from '@/content/imageSlots';

const FOLDER = join(__dirname, '..', '..', 'assets', 'images', 'redesign');

describe('image slots', () => {
  it('are the six planned slots, named after their files', () => {
    expect(IMAGE_SLOT_NAMES).toEqual([
      'onboarding-1',
      'onboarding-2',
      'onboarding-3',
      'home-hero',
      'stories-hero',
      'flame-intro',
    ]);
    for (const name of IMAGE_SLOT_NAMES) {
      const { file, kind } = IMAGE_SLOTS[name];
      expect(file.replace(/\.\w+$/, '')).toBe(name);
      // Photos are JPG; illustrations need a transparent PNG.
      expect(file.endsWith(kind === 'photo' ? '.jpg' : '.png')).toBe(true);
    }
  });

  it.each(IMAGE_SLOT_NAMES)('%s is wired up exactly when its file is there', (name) => {
    const { file, source } = IMAGE_SLOTS[name];
    expect(source !== null).toBe(existsSync(join(FOLDER, file)));
  });
});
