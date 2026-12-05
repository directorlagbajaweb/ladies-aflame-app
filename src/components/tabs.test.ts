// Node built-ins, typed locally: the project has no @types/node (see bible.test.ts).
declare const __dirname: string;
const { existsSync } = require('fs') as { existsSync(path: string): boolean };
const { join } = require('path') as { join(...parts: string[]): string };

import { TABS } from '@/components/tabs';

const APP = join(__dirname, '..', 'app');

describe('tabs', () => {
  it('are Home, Bible, Stories, Journal and Profile, in that order', () => {
    expect(TABS.map((t) => t.label)).toEqual(['Home', 'Bible', 'Stories', 'Journal', 'Profile']);
  });

  it('have Stories in place of Prayer', () => {
    expect(TABS.map((t) => t.name)).toContain('stories');
    expect(TABS.map((t) => t.name)).not.toContain('prayer');
  });

  it('each have a screen file in src/app/(tabs) and a matching link', () => {
    for (const tab of TABS) {
      expect(existsSync(join(APP, '(tabs)', `${tab.name}.tsx`))).toBe(true);
      expect(tab.href).toBe(tab.name === 'index' ? '/' : `/${tab.name}`);
    }
  });

  it('keep Prayer as a pushed screen outside the tabs', () => {
    expect(existsSync(join(APP, '(tabs)', 'prayer.tsx'))).toBe(false);
    expect(existsSync(join(APP, 'prayer.tsx'))).toBe(true);
  });
});
