import { failureKind, failureSummary } from './failure';

describe('failureKind', () => {
  it('is offline only when nothing answered', () => {
    expect(failureKind(0)).toBe('offline');
    expect(failureKind(undefined)).toBe('offline');
  });

  it('is a server problem for any answer', () => {
    for (const s of [400, 401, 403, 404, 406, 500, 503]) expect(failureKind(s)).toBe('server');
  });
});

describe('failureSummary', () => {
  it('shows the status, code and message', () => {
    expect(failureSummary({ status: 401, code: '42501', message: 'permission denied for table stories' })).toBe(
      'HTTP 401 · 42501 · permission denied for table stories'
    );
    expect(failureSummary({ status: 0, code: '', message: 'TypeError: Network request failed' })).toBe(
      'no response · TypeError: Network request failed'
    );
  });
});
