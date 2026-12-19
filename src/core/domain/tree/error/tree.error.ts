import { DomainError } from '../../../../common/error/domain.error.js';

export class TreeNotFoundError extends DomainError {
  constructor() {
    super('not_found', 'TREE_NOT_FOUND', '트리를 찾을 수 없어요.');
  }
}

export class InviteNotFoundError extends DomainError {
  constructor() {
    super('not_found', 'INVITE_NOT_FOUND', '초대 링크가 올바르지 않아요.');
  }
}

export class TreeClosedError extends DomainError {
  constructor() {
    super('forbidden', 'TREE_CLOSED', '읽기 전용 트리예요.');
  }
}

export class TreeFullError extends DomainError {
  constructor() {
    super('conflict', 'TREE_FULL', '인원이 가득 찼어요.');
  }
}

export class TreeDatePassedError extends DomainError {
  constructor() {
    super('bad_request', 'TREE_DATE_PASSED', '이미 지난 날짜예요.');
  }
}
