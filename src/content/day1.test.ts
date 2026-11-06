import { DAY_1 } from './day1';

it('Day 1 content is complete and matches the approved text', () => {
  expect(DAY_1.badge.trim()).not.toBe('');
  expect(DAY_1.verse.trim()).not.toBe('');
  expect(DAY_1.reference.trim()).not.toBe('');
  expect(DAY_1.tags.length).toBeGreaterThan(0);
  for (const tag of DAY_1.tags) expect(tag.label.trim()).not.toBe('');

  expect(DAY_1.verse).toBe(
    'Though thy beginning was small, yet thy latter end should greatly increase.'
  );
  expect(DAY_1.reference).toBe('Job 8:7 KJV');
});
