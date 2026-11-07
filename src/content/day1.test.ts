import { DAY_1 } from './day1';

it('Day 1 content is complete and matches the approved text', () => {
  expect(DAY_1.badge.trim()).not.toBe('');
  expect(DAY_1.verse.trim()).not.toBe('');
  expect(DAY_1.reference.trim()).not.toBe('');
  expect(DAY_1.date.trim()).not.toBe('');
  expect(DAY_1.declaration.trim()).not.toBe('');
  expect(DAY_1.theme.trim()).not.toBe('');
  expect(DAY_1.audioDuration.trim()).not.toBe('');
  expect(DAY_1.tags.length).toBeGreaterThan(0);
  for (const tag of DAY_1.tags) expect(tag.label.trim()).not.toBe('');

  expect(DAY_1.verse).toBe(
    'Though thy beginning was small, yet thy latter end should greatly increase.'
  );
  expect(DAY_1.reference).toBe('Job 8:7 KJV');

  // The Home tags repeat the theme and audio length; keep them in step.
  const labels = DAY_1.tags.map((t) => t.label);
  expect(labels).toContain(DAY_1.theme);
  expect(labels).toContain(DAY_1.audioDuration);
});
