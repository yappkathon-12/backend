import { DomainError } from './domain.error.js';

/** 본인 것(일정·기록·댓글)만 바꿀 수 있다 */
export class NotOwnerError extends DomainError {
  constructor() {
    super('forbidden', 'NOT_OWNER', '본인 것만 바꿀 수 있어요.');
  }
}
