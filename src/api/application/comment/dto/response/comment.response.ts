import type { Comment } from '../../../../../core/domain/comment/repository/comment.repository.js';

export interface CommentResponse {
  id: string;
  recordId: string;
  userId: string;
  nickname: string;
  body: string;
  createdAt: string;
}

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
