import { z } from 'zod';
import { dateTime } from '../../../../support/rest/date-time.js';
import type { RecordDetail } from '../../../../../core/application/record/record.service.js';
import type { RecordEntry } from '../../../../../core/domain/record/repository/record.repository.js';
import { toStartTime } from '../../../../../core/domain/timetable/service/schedule-policy.js';

export const recordSummaryResponseSchema = z
  .object({
    id: z.string(),
    itemId: z.string(),
    userId: z.string(),
    nickname: z.string(),
    itemTitle: z.string(),
    startTime: z.string().describe('KST HH:MM'),
    ornamentSlot: z.number().int(),
    hasPhoto: z.boolean(),
    createdAt: dateTime(),
  })
  .describe('트리 뷰 오너먼트 하나 (사진은 상세에서만 불러온다)');

export const recordDetailResponseSchema = recordSummaryResponseSchema.extend({
  body: z.string().nullable(),
  photoUrl: z.string().nullable().describe('1시간짜리 signed URL'),
  photoPath: z.string().nullable(),
  updatedAt: dateTime(),
});

export const photoUploadResponseSchema = z.object({
  path: z.string().describe('기록 등록·수정 때 photoPath 로 보낸다'),
  uploadUrl: z.string().describe('이 주소로 PUT 하면 된다'),
  token: z
    .string()
    .describe('supabase-js uploadToSignedUrl(path, token, file) 용'),
});

export type RecordSummaryResponse = z.infer<typeof recordSummaryResponseSchema>;
export type RecordDetailResponse = z.infer<typeof recordDetailResponseSchema>;
export type PhotoUploadResponse = z.infer<typeof photoUploadResponseSchema>;

export function toRecordSummary(record: RecordEntry): RecordSummaryResponse {
  return {
    id: record.id,
    itemId: record.itemId,
    userId: record.userId,
    nickname: record.nickname,
    itemTitle: record.itemTitle,
    startTime: toStartTime(record.itemStartAt),
    ornamentSlot: record.ornamentSlot,
    hasPhoto: record.photoPath !== null,
    createdAt: record.createdAt.toISOString(),
  };
}

export function toRecordDetail(record: RecordDetail): RecordDetailResponse {
  return {
    ...toRecordSummary(record),
    body: record.body,
    photoUrl: record.photoUrl,
    photoPath: record.photoPath,
    updatedAt: record.updatedAt.toISOString(),
  };
}
