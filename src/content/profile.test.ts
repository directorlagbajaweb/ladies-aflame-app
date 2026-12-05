import { firstName, greetingFor, initialFor } from '@/content/profile';

describe('profile name', () => {
  it('greets by first name', () => {
    expect(greetingFor('Grace Okafor')).toBe('Welcome back, Grace');
    expect(greetingFor('  Ada  ')).toBe('Welcome back, Ada');
  });

  it('falls back to "Welcome back" without a name', () => {
    for (const name of [null, undefined, '', '   ']) {
      expect(greetingFor(name)).toBe('Welcome back');
      expect(firstName(name)).toBeNull();
    }
  });

  it("uses the first name's first letter, upper-cased, for the avatar", () => {
    expect(initialFor('grace okafor')).toBe('G');
    expect(initialFor('  ëmilie')).toBe('Ë');
    // A character made of two UTF-16 units stays whole.
    expect(initialFor('𝒜da')).toBe('𝒜');
  });

  it('has no initial without a name (the avatar shows the logo mark)', () => {
    for (const name of [null, undefined, '', '   ']) expect(initialFor(name)).toBeNull();
  });
});
