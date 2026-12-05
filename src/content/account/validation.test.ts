import {
  breakableEmail,
  checkNewPassword,
  PASSWORDS_DIFFER,
  checkEmail,
  checkName,
  checkPassword,
  cleanCode,
  fieldState,
  isCompleteCode,
} from './validation';

const value = (c: ReturnType<typeof checkName>) => (c.ok ? c.value : null);
const error = (c: ReturnType<typeof checkName>) => (c.ok ? null : c.error);

describe('checkName', () => {
  it('accepts first names from many languages, trimmed with single spaces', () => {
    for (const name of ['Grace', 'Zoë', 'Mary-Anne', "O'Brien", 'D’Arcy', 'Ngozi', 'José', 'Анна', '玲', 'St. Clair']) {
      expect(value(checkName(name))).toBe(name);
    }
    expect(value(checkName('  Mary   Anne  '))).toBe('Mary Anne');
  });

  it('asks for a name when empty or only spaces', () => {
    expect(error(checkName(''))).toBe('Please enter your first name.');
    expect(error(checkName('   '))).toBe('Please enter your first name.');
  });

  it('refuses digits, emoji, symbols and punctuation-only names', () => {
    for (const name of ['Grace2', '🔥', 'Grace!', 'a@b', '--', "'", '...']) {
      expect(error(checkName(name))).toBe('Use letters only. Spaces, hyphens and apostrophes are fine.');
    }
  });

  it('allows 40 characters and refuses 41', () => {
    expect(value(checkName('a'.repeat(40)))).toBe('a'.repeat(40));
    expect(error(checkName('a'.repeat(41)))).toBe('Please keep it to 40 characters.');
  });
});

describe('checkEmail', () => {
  it('accepts an email, trimmed and lower-cased', () => {
    expect(value(checkEmail('  Grace@Example.ORG '))).toBe('grace@example.org');
    expect(value(checkEmail('a.b+c@mail.co.uk'))).toBe('a.b+c@mail.co.uk');
  });

  it('asks for an email when empty', () => {
    expect(error(checkEmail('  '))).toBe('Please enter your email.');
  });

  it('refuses things that are not an email', () => {
    for (const email of ['grace', 'grace@', '@example.org', 'grace@example', 'grace@example.o', 'gr ace@example.org', 'a@b@c.org', 'grace@.org']) {
      expect(error(checkEmail(email))).toBe("That doesn't look like an email address.");
    }
    expect(error(checkEmail(`${'a'.repeat(250)}@example.org`))).toBe("That doesn't look like an email address.");
  });
});

describe('checkPassword', () => {
  it('needs at least 8 characters, counting spaces, never trimmed', () => {
    expect(error(checkPassword(''))).toBe('Please choose a password.');
    expect(error(checkPassword('1234567'))).toBe('Use at least 8 characters.');
    expect(value(checkPassword('12345678'))).toBe('12345678');
    expect(value(checkPassword('  pass  '))).toBe('  pass  ');
  });

  it('refuses more than 72 bytes', () => {
    expect(value(checkPassword('a'.repeat(72)))).toBe('a'.repeat(72));
    expect(error(checkPassword('a'.repeat(73)))).toBe('That password is too long. Please use a shorter one.');
    // 4 bytes each: 19 of them is 76 bytes.
    expect(error(checkPassword('😀'.repeat(19)))).toBe('That password is too long. Please use a shorter one.');
  });
});

describe('the code', () => {
  it('keeps digits only, at most six, from typing or a paste', () => {
    expect(cleanCode('12 34 56')).toBe('123456');
    expect(cleanCode('Your code: 987654.')).toBe('987654');
    expect(cleanCode('12345678')).toBe('123456');
    expect(cleanCode('abc')).toBe('');
  });

  it('is complete at exactly six digits', () => {
    expect(isCompleteCode('123456')).toBe(true);
    expect(isCompleteCode('12345')).toBe(false);
    expect(isCompleteCode('12345a')).toBe(false);
  });
});

describe('fieldState', () => {
  const ok = checkEmail('grace@example.org');
  const bad = checkEmail('grace@');

  it('is empty before anything is typed, and focused while typing', () => {
    expect(fieldState({ value: '', focused: false, touched: false, check: checkEmail('') })).toBe('empty');
    expect(fieldState({ value: 'gr', focused: true, touched: false, check: bad })).toBe('focused');
  });

  it('never shows invalid while the person is still typing', () => {
    expect(fieldState({ value: 'grace@', focused: true, touched: true, check: bad })).toBe('focused');
    expect(fieldState({ value: 'grace@', focused: false, touched: false, check: bad })).toBe('empty');
  });

  it('shows valid or invalid once the field is left', () => {
    expect(fieldState({ value: 'grace@example.org', focused: false, touched: true, check: ok })).toBe('valid');
    expect(fieldState({ value: 'grace@', focused: false, touched: true, check: bad })).toBe('invalid');
    expect(fieldState({ value: '', focused: false, touched: true, check: checkEmail('') })).toBe('invalid');
  });
});

describe('breakableEmail', () => {
  it('adds invisible break points after the @ and before each dot, and nothing else', () => {
    const shown = breakableEmail('grace.longname@mail.example.org');
    expect(shown).toBe('grace\u200B.longname@\u200Bmail\u200B.example\u200B.org');
    expect(shown.replace(/\u200B/g, '')).toBe('grace.longname@mail.example.org');
  });
});

describe('checkNewPassword', () => {
  it('needs an acceptable password first, then the same one again', () => {
    expect(checkNewPassword('short', 'short').password.ok).toBe(false);
    expect(checkNewPassword('short', 'short').confirm.ok).toBe(false);
    expect(checkNewPassword('long enough', '').confirm).toEqual({ ok: false, error: 'Please type the password again.' });
    expect(checkNewPassword('long enough', 'long enougH').confirm).toEqual({ ok: false, error: PASSWORDS_DIFFER });
    expect(checkNewPassword('long enough', 'long enough')).toEqual({
      password: { ok: true, value: 'long enough' },
      confirm: { ok: true, value: 'long enough' },
    });
  });

  it('compares exactly, spaces included (passwords are never trimmed)', () => {
    expect(checkNewPassword('long enough ', 'long enough').confirm.ok).toBe(false);
  });
});
