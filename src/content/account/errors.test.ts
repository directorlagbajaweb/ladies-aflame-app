import {
  CODE_LIFETIME_SECONDS,
  isAlreadyRegistered,
  isOfflineError,
  mapAuthError,
  PROBLEMS,
  RESET_SENT,
  resetRequestResult,
} from './errors';

const apiError = (code: string, status = 400, message = '') => ({ name: 'AuthApiError', code, status, message });

describe('mapAuthError', () => {
  it('says offline for network failures', () => {
    const offline = [
      { name: 'AuthRetryableFetchError', status: 0, message: 'Network request failed' },
      { name: 'TypeError', message: 'Network request failed' },
      { name: 'TypeError', message: 'Failed to fetch' },
    ];
    for (const e of offline) {
      expect(isOfflineError(e)).toBe(true);
      expect(mapAuthError(e)).toEqual({ kind: 'offline', message: PROBLEMS.offline });
    }
  });

  it('offers Log in when the email is already registered', () => {
    for (const code of ['user_already_exists', 'email_exists']) {
      expect(mapAuthError(apiError(code, 422))).toEqual({
        kind: 'alreadyRegistered',
        message: 'That email is already registered. Log in instead.',
        action: 'logIn',
      });
    }
  });

  it('tells a wrong code from an expired one by when it was sent', () => {
    const now = 1_000_000_000;
    const recent = now - 60_000;
    const old = now - (CODE_LIFETIME_SECONDS * 1000 + 1);
    expect(mapAuthError(apiError('otp_expired', 403), { codeSentAt: recent, now }).kind).toBe('wrongCode');
    expect(mapAuthError(apiError('otp_expired', 403), { codeSentAt: old, now })).toEqual({
      kind: 'expiredCode',
      message: PROBLEMS.expiredCode,
      action: 'resend',
    });
    // Unknown send time: assume the code is simply wrong.
    expect(mapAuthError(apiError('otp_expired', 403)).kind).toBe('wrongCode');
  });

  it('says how long to wait before another code', () => {
    const e = apiError('over_email_send_rate_limit', 429, 'For security purposes, you can only request this after 42 seconds.');
    expect(mapAuthError(e)).toEqual({
      kind: 'waitToResend',
      message: 'Please wait 42 seconds before asking for another code.',
      waitSeconds: 42,
    });
    expect(mapAuthError(apiError('over_email_send_rate_limit', 429, 'Email rate limit exceeded')).kind).toBe('tooManyEmails');
    expect(mapAuthError({ name: 'AuthApiError', status: 429, message: 'only request this after 1 second' }).message).toBe(
      'Please wait 1 second before asking for another code.'
    );
  });

  it('says too many tries for rate limits', () => {
    expect(mapAuthError(apiError('over_request_rate_limit', 429)).kind).toBe('tooManyAttempts');
    expect(mapAuthError({ name: 'AuthApiError', status: 429, message: 'Too many requests' }).kind).toBe('tooManyAttempts');
  });

  it('maps the remaining known codes', () => {
    expect(mapAuthError(apiError('weak_password', 422)).kind).toBe('weakPassword');
    expect(mapAuthError({ name: 'AuthWeakPasswordError', status: 422, message: '' }).kind).toBe('weakPassword');
    expect(mapAuthError(apiError('email_address_invalid')).kind).toBe('invalidEmail');
    expect(mapAuthError(apiError('email_address_not_authorized')).kind).toBe('emailNotAllowed');
    expect(mapAuthError(apiError('signup_disabled', 422)).kind).toBe('signupClosed');
  });

  it('falls back to a general message, and copes with anything thrown', () => {
    for (const e of [apiError('unexpected_failure', 500), null, undefined, 'boom', 42, {}]) {
      expect(mapAuthError(e)).toEqual({ kind: 'unknown', message: PROBLEMS.unknown });
    }
  });

  it('never repeats the server message', () => {
    const e = apiError('unexpected_failure', 500, 'secret detail grace@example.org');
    expect(mapAuthError(e).message).not.toContain('grace');
  });
});

describe('isAlreadyRegistered', () => {
  it('is true only for a user with an empty identities list', () => {
    expect(isAlreadyRegistered({ id: 'x', identities: [] })).toBe(true);
    expect(isAlreadyRegistered({ id: 'x', identities: [{ id: 'i' }] })).toBe(false);
    expect(isAlreadyRegistered({ id: 'x' })).toBe(false);
    expect(isAlreadyRegistered(null)).toBe(false);
  });
});

describe('log in and password reset errors', () => {
  it('says the email or password is wrong, without saying which', () => {
    expect(mapAuthError(apiError('invalid_credentials'))).toEqual({
      kind: 'wrongCredentials',
      message: "That email or password isn't right.",
    });
    // Older servers send only the message.
    expect(mapAuthError({ name: 'AuthApiError', status: 400, message: 'Invalid login credentials' }).kind).toBe(
      'wrongCredentials'
    );
  });

  it('spots an email that was never confirmed', () => {
    expect(mapAuthError(apiError('email_not_confirmed')).kind).toBe('emailNotConfirmed');
  });

  it('asks for a different new password', () => {
    expect(mapAuthError(apiError('same_password', 422))).toEqual({
      kind: 'samePassword',
      message: PROBLEMS.samePassword,
    });
  });

  it('starts the reset again when its session is gone', () => {
    for (const e of [apiError('session_not_found', 403), { name: 'AuthSessionMissingError', status: 400, message: 'Auth session missing!' }]) {
      expect(mapAuthError(e)).toEqual({ kind: 'resetExpired', message: PROBLEMS.resetExpired, action: 'startOver' });
    }
  });
});

describe('resetRequestResult', () => {
  it('always says the same thing when a request went out, so it never reveals an account', () => {
    expect(RESET_SENT).toBe("If there's an account for that email, we've sent a code.");
    for (const e of [null, apiError('user_not_found', 404), apiError('email_address_invalid'), apiError('unexpected_failure', 500), new Error('x')]) {
      expect(resetRequestResult(e)).toEqual({ sent: true });
    }
  });

  it('says offline, or how long to wait, since neither reveals anything', () => {
    expect(resetRequestResult({ name: 'AuthRetryableFetchError', status: 0, message: 'Network request failed' })).toEqual({
      sent: false,
      problem: { kind: 'offline', message: PROBLEMS.offline },
    });
    const wait = resetRequestResult(apiError('over_email_send_rate_limit', 429, 'For security purposes, you can only request this after 42 seconds.'));
    expect(wait).toEqual({ sent: false, problem: expect.objectContaining({ kind: 'waitToResend', waitSeconds: 42 }) });
    expect(resetRequestResult(apiError('over_request_rate_limit', 429))).toEqual({
      sent: false,
      problem: expect.objectContaining({ kind: 'tooManyAttempts' }),
    });
  });
});
