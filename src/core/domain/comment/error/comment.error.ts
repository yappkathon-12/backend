import { DomainError } from '../../../../common/error/domain.error.js';

export class CommentNotFoundError extends DomainError {
  constructor() {
    super('not_found', 'COMMENT_NOT_FOUND', '댓글을 찾을 수 없어요.');
  }
}
