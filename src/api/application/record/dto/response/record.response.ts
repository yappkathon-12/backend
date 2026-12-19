import type { RecordDetail } from '../../../../../core/application/record/record.service.js';
import type { PhotoUpload } from '../../../../../core/domain/record/repository/photo-storage.js';
import type { RecordEntry } from '../../../../../core/domain/record/repository/record.repository.js';
import { toStartTime } from '../../../../../core/domain/timetable/service/schedule-policy.js';

/** 트리 뷰 오너먼트 하나 (사진은 상세에서만 불러온다) */
export interface RecordSummaryResponse {
  id: string;
  itemId: string;
  userId: string;
  nickname: string;
  itemTitle: string;
  /** KST HH:MM */
  startTime: string;
  ornamentSlot: number;
  hasPhoto: boolean;
  createdAt: string;
}

export interface RecordDetailResponse extends RecordSummaryResponse {
  body: string | null;
  /** 1시간짜리 signed URL */
  photoUrl: string | null;
  photoPath: string | null;
  updatedAt: string;
}

export interface PhotoUploadResponse extends PhotoUpload {
  /** 기록 등록·수정 때 photoPath 로 보낸다 */
  path: string;
}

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
