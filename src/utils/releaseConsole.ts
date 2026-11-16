// Release builds write nothing to the console.
//
// Privacy: an error message can contain journal text. When a screen throws,
// React and React Native write the error and its stack with console.error,
// which ends up in the device log in release builds too. So outside
// development every console method does nothing. Imported first by the root
// layout, before anything can throw.
//
// Not covered: React Native also passes caught errors to its native error
// handler. See RELEASE-CHECKLIST.md.

const LEVELS = ['log', 'info', 'warn', 'error', 'debug', 'trace'] as const;

export function silenceConsole(target: Pick<Console, (typeof LEVELS)[number]>): void {
  const silent = () => {};
  for (const level of LEVELS) target[level] = silent;
}

if (!__DEV__) silenceConsole(console);
