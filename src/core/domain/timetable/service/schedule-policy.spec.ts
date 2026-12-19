import {
  scheduleStartAt,
  START_TIME_PATTERN,
  toStartTime,
} from './schedule-policy.js';

describe('schedule-policy', () => {
  it('시작 시각은 트리 날짜의 KST 로 저장하고 그대로 되돌린다', () => {
    const startAt = scheduleStartAt('2026-12-24', '00:10');
    expect(startAt.toISOString()).toBe('2026-12-23T15:10:00.000Z');
    expect(toStartTime(startAt)).toBe('00:10');
    expect(toStartTime(scheduleStartAt('2026-12-25', '23:50'))).toBe('23:50');
  });

  it('10분 단위 HH:MM 만 받는다', () => {
    expect(START_TIME_PATTERN.test('14:00')).toBe(true);
    expect(START_TIME_PATTERN.test('09:30')).toBe(true);
    for (const bad of ['14:05', '24:00', '9:00', '14:60', '14:00:00'])
      expect(START_TIME_PATTERN.test(bad)).toBe(false);
  });
});
