import type { ScheduleStatus } from '../service/schedule-policy.js';

export interface ScheduleItem {
  id: string;
  timetableId: string;
  treeId: string;
  userId: string;
  startAt: Date;
  title: string;
  place: string | null;
  memo: string | null;
  status: ScheduleStatus;
  /** 기록이 있으면 그 id (= 트리에 걸린 오너먼트) */
  recordId: string | null;
}

export interface Timetable {
  userId: string;
  /** null 이면 미확정 (본인만 본다) */
  confirmedAt: Date | null;
  /** 시작 시각순 */
  items: ScheduleItem[];
}

export interface ScheduleItemInput {
  startAt: Date;
  title: string;
  place: string | null;
  memo: string | null;
}

/** done 은 기록 트리거만 바꾼다 */
export type ScheduleItemPatch = Partial<ScheduleItemInput> & {
  status?: 'planned' | 'skipped';
};

export abstract class TimetableRepository {
  /** 보는 사람 본인 것 + 확정된 다른 멤버 것, 멤버 참여순 */
  abstract listVisible(treeId: string, viewerId: string): Promise<Timetable[]>;
  abstract findTimetable(
    treeId: string,
    userId: string,
  ): Promise<Timetable | null>;
  abstract findItem(itemId: string): Promise<ScheduleItem | null>;
  /**
   * 타임테이블이 없으면 만들고 일정을 넣는다.
   * maxItems 이상이면 TooManyScheduleItemsError, 같은 시각이 있으면 ScheduleTimeTakenError.
   */
  abstract addItem(
    treeId: string,
    userId: string,
    input: ScheduleItemInput,
    maxItems: number,
  ): Promise<string>;
  /** 같은 시각이 있으면 ScheduleTimeTakenError */
  abstract updateItem(itemId: string, patch: ScheduleItemPatch): Promise<void>;
  abstract deleteItem(itemId: string): Promise<void>;
  /** 일정이 1개 이상이면 confirmed_at 을 기록(이미 확정이면 그대로)하고 true. 일정이 없으면 false */
  abstract confirm(treeId: string, userId: string): Promise<boolean>;
}
