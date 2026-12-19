import { z } from 'zod';
import { START_TIME_PATTERN } from '../../../../../core/domain/timetable/service/schedule-policy.js';
import { optionalText } from '../../../../support/rest/optional-text.js';

const startTime = z
  .string()
  .regex(START_TIME_PATTERN, 'startTime 은 10분 단위 HH:MM 이어야 해요.');
const title = z.string().trim().min(1).max(20);

export const createScheduleItemSchema = z.strictObject({
  startTime,
  title,
  place: optionalText(30),
  memo: optionalText(50),
});

/** 보낸 필드만 바꾼다. status 는 건너뜀(skipped)·되돌리기(planned)만 */
export const updateScheduleItemSchema = z.strictObject({
  startTime: startTime.optional(),
  title: title.optional(),
  place: optionalText(30),
  memo: optionalText(50),
  status: z.enum(['planned', 'skipped']).optional(),
});

export type CreateScheduleItemRequest = z.infer<typeof createScheduleItemSchema>;
export type UpdateScheduleItemRequest = z.infer<typeof updateScheduleItemSchema>;
