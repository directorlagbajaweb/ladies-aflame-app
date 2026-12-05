import { formatCountdown, RESEND_GAP_SECONDS, resendAccessibilityLabel, resendLabel, resendSecondsLeft } from './resendTimer';

describe('resend timer', () => {
  it('waits 60 seconds after each code for now', () => {
    expect(RESEND_GAP_SECONDS).toBe(60);
    const sent = 1_000_000;
    expect(resendSecondsLeft(sent, sent)).toBe(60);
    expect(resendSecondsLeft(sent, sent + 500)).toBe(60);
    expect(resendSecondsLeft(sent, sent + 18_200)).toBe(42);
    expect(resendSecondsLeft(sent, sent + 59_001)).toBe(1);
    expect(resendSecondsLeft(sent, sent + 60_000)).toBe(0);
    expect(resendSecondsLeft(sent, sent + 600_000)).toBe(0);
  });

  it('can use a 30-second gap later, and needs no wait before the first code', () => {
    expect(resendSecondsLeft(0, 10_000, 30)).toBe(20);
    expect(resendSecondsLeft(null, 10_000)).toBe(0);
  });

  it('labels the button with the countdown', () => {
    expect(formatCountdown(42)).toBe('0:42');
    expect(formatCountdown(60)).toBe('1:00');
    expect(formatCountdown(5)).toBe('0:05');
    expect(resendLabel(42)).toBe('Resend code (0:42)');
    expect(resendLabel(0)).toBe('Resend code');
    expect(resendAccessibilityLabel(42)).toBe('Resend code, available in 42 seconds');
    expect(resendAccessibilityLabel(1)).toBe('Resend code, available in 1 second');
    expect(resendAccessibilityLabel(0)).toBe('Resend code');
  });
});
