import { AUDIO_ENABLED, PASSWORD_RESET_ENABLED, showListen } from './features';
import { CONTACT_EMAIL, PASSWORD_HELP_MAILTO, PASSWORD_HELP_TEXT } from './account/passwordHelp';

describe('features switched off for the first release', () => {
  it('audio and password reset are off', () => {
    expect(AUDIO_ENABLED).toBe(false);
    expect(PASSWORD_RESET_ENABLED).toBe(false);
  });

  it('hides Listen while audio is off, even for a day with audio', () => {
    expect(showListen(true)).toBe(false);
    expect(showListen(false)).toBe(false);
  });

  it('brings Listen back with audio on, only for days that have audio', () => {
    expect(showListen(true, true)).toBe(true);
    expect(showListen(false, true)).toBe(false);
  });
});

describe('the password help note', () => {
  it('reads as one sentence with the contact address', () => {
    expect(PASSWORD_HELP_TEXT).toBe(
      "Forgot your password? Email ladiesaflame.app@gmail.com and we'll help you."
    );
  });

  it('opens the mail app addressed to the ministry', () => {
    expect(CONTACT_EMAIL).toBe('ladiesaflame.app@gmail.com');
    expect(PASSWORD_HELP_MAILTO.startsWith('mailto:ladiesaflame.app@gmail.com?subject=')).toBe(true);
    expect(PASSWORD_HELP_MAILTO).not.toContain(' ');
  });
});
