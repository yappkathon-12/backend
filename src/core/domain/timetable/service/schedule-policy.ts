/** 타임테이블당 최대 일정 수 (DB 트리거와 같은 값) */
export const MAX_SCHEDULE_ITEMS = 10;

export const SCHEDULE_STATUSES = ['planned', 'done', 'skipped'] as const;
export type ScheduleStatus = (typeof SCHEDULE_STATUSES)[number];

/** 시작 시각 HH:MM, 10분 단위 */
export const START_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]0$/;

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** start_at = 트리 날짜 + 시작 시각(KST) */
export function scheduleStartAt(treeDate: string, startTime: string): Date {
  return new Date(`${treeDate}T${startTime}:00+09:00`);
}

/** start_at → KST HH:MM */
export function toStartTime(startAt: Date): string {
  return new Date(startAt.getTime() + KST_OFFSET_MS).toISOString().slice(11, 16);
}
