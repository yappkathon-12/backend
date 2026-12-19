import type {
  ScheduleItem,
  Timetable,
} from '../../../../../core/domain/timetable/repository/timetable.repository.js';
import {
  type ScheduleStatus,
  toStartTime,
} from '../../../../../core/domain/timetable/service/schedule-policy.js';

export interface ScheduleItemResponse {
  id: string;
  userId: string;
  /** KST HH:MM */
  startTime: string;
  startAt: string;
  title: string;
  place: string | null;
  memo: string | null;
  status: ScheduleStatus;
  /** 기록이 있으면 그 id */
  recordId: string | null;
}

export interface TimetableResponse {
  userId: string;
  /** null 이면 미확정 */
  confirmedAt: string | null;
  items: ScheduleItemResponse[];
}

export function toScheduleItemResponse(item: ScheduleItem): ScheduleItemResponse {
  return {
    id: item.id,
    userId: item.userId,
    startTime: toStartTime(item.startAt),
    startAt: item.startAt.toISOString(),
    title: item.title,
    place: item.place,
    memo: item.memo,
    status: item.status,
    recordId: item.recordId,
  };
}

export function toTimetableResponse(timetable: Timetable): TimetableResponse {
  return {
    userId: timetable.userId,
    confirmedAt: timetable.confirmedAt?.toISOString() ?? null,
    items: timetable.items.map(toScheduleItemResponse),
  };
}
