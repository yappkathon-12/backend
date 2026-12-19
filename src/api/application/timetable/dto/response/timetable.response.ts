import type {
  ScheduleItem,
  Timetable,
} from '../../../../../core/domain/timetable/repository/timetable.repository.js';
import { z } from 'zod';
import { dateTime } from '../../../../support/rest/date-time.js';
import {
  SCHEDULE_STATUSES,
  toStartTime,
} from '../../../../../core/domain/timetable/service/schedule-policy.js';

export const scheduleItemResponseSchema = z.object({
  id: z.string(),
  userId: z.string(),
  startTime: z.string().describe('KST HH:MM'),
  startAt: dateTime(),
  title: z.string(),
  place: z.string().nullable(),
  memo: z.string().nullable(),
  status: z.enum(SCHEDULE_STATUSES),
  recordId: z.string().nullable().describe('기록이 있으면 그 id'),
});

export const timetableResponseSchema = z.object({
  userId: z.string(),
  confirmedAt: dateTime().nullable().describe('null 이면 미확정'),
  items: z.array(scheduleItemResponseSchema),
});

export type ScheduleItemResponse = z.infer<typeof scheduleItemResponseSchema>;
export type TimetableResponse = z.infer<typeof timetableResponseSchema>;

export function toScheduleItemResponse(
  item: ScheduleItem,
): ScheduleItemResponse {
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
