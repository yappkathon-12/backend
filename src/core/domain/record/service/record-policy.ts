import { randomUUID } from 'node:crypto';
import {
  EmptyRecordError,
  InvalidPhotoPathError,
} from '../error/record.error.js';
import type { RecordContent } from '../repository/record.repository.js';

export const RECORD_BODY_MAX = 300;

/** 사진 보기 signed URL 유효 시간 (1시간) */
export const PHOTO_VIEW_TTL_SECONDS = 60 * 60;

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';

/** {tree_id}/{user_id}/{uuid}.jpg (프론트가 JPEG 로 줄여 올린다) */
export function newPhotoPath(treeId: string, userId: string): string {
  return `${treeId}/${userId}/${randomUUID()}.jpg`;
}

/** 공백뿐인 글은 없는 것으로 본다. 사진·글이 둘 다 없거나, 사진이 본인 경로가 아니면 거부 */
export function toRecordContent(
  input: RecordContent,
  treeId: string,
  userId: string,
): RecordContent {
  const body = input.body?.trim() || null;
  const photoPath = input.photoPath || null;
  if (!body && !photoPath) throw new EmptyRecordError();
  // treeId·userId 는 uuid 라 정규식에 그대로 넣어도 된다
  if (photoPath && !new RegExp(`^${treeId}/${userId}/${UUID}\\.jpg$`).test(photoPath))
    throw new InvalidPhotoPathError();
  return { body, photoPath };
}
