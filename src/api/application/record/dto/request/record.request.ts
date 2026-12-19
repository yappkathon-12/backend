import { z } from 'zod';
import { RECORD_BODY_MAX } from '../../../../../core/domain/record/service/record-policy.js';
import { optionalText } from '../../../../support/rest/optional-text.js';

/**
 * 등록: 사진·글 중 하나 이상. 수정: 보낸 필드만 바꾸고 null 은 지운다.
 * photoPath 는 POST /trees/:treeId/record-photos 가 준 path.
 */
export const recordSchema = z.strictObject({
  body: optionalText(RECORD_BODY_MAX),
  photoPath: z.string().max(200).nullish(),
});

export type RecordRequest = z.infer<typeof recordSchema>;
