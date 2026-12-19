import { z } from 'zod';
import { dateTime } from '../../../../support/rest/date-time.js';
import type { Comment } from '../../../../../core/domain/comment/repository/comment.repository.js';

export const commentResponseSchema = z.object({
  id: z.string(),
  recordId: z.string(),
  userId: z.string(),
  nickname: z.string(),
  body: z.string(),
  createdAt: dateTime(),
});

export type CommentResponse = z.infer<typeof commentResponseSchema>;

export function toCommentResponse(comment: Comment): CommentResponse {
  return {
    id: comment.id,
    recordId: comment.recordId,
    userId: comment.userId,
    nickname: comment.nickname,
    body: comment.body,
    createdAt: comment.createdAt.toISOString(),
  };
}
