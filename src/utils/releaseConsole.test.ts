import { silenceConsole } from '@/utils/releaseConsole';

describe('silenceConsole', () => {
  it('turns every console method into a no-op', () => {
    const calls: string[] = [];
    const record = (level: string) => (..._args: unknown[]) => {
      calls.push(level);
    };
    const target = {
      log: record('log'),
      info: record('info'),
      warn: record('warn'),
      error: record('error'),
      debug: record('debug'),
      trace: record('trace'),
    };
    silenceConsole(target);
    target.log('a');
    target.info('a');
    target.warn('a');
    target.error(new Error('secret journal words'));
    target.debug('a');
    target.trace('a');
    expect(calls).toEqual([]);
  });
});
