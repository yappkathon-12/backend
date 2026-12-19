import { TREE_DATE_PATTERN, treeEndsAt } from './tree-policy.js';

describe('tree policy', () => {
  it('12/24, 12/25 만 허용한다', () => {
    expect(TREE_DATE_PATTERN.test('2026-12-24')).toBe(true);
    expect(TREE_DATE_PATTERN.test('2026-12-25')).toBe(true);
    expect(TREE_DATE_PATTERN.test('2026-12-26')).toBe(false);
    expect(TREE_DATE_PATTERN.test('2026-11-24')).toBe(false);
  });

  it('ends_at 은 다음 날 00:00 KST', () => {
    expect(treeEndsAt('2026-12-24').toISOString()).toBe(
      '2026-12-24T15:00:00.000Z',
    );
    expect(treeEndsAt('2026-12-25').toISOString()).toBe(
      '2026-12-25T15:00:00.000Z',
    );
  });
});
