import { DomainError } from '../../../../common/error/domain.error.js';

export class NotMemberError extends DomainError {
  constructor() {
    super('forbidden', 'NOT_MEMBER', '이 트리의 멤버가 아니에요.');
  }
}

export class OrnamentTakenError extends DomainError {
  constructor() {
    super('conflict', 'ORNAMENT_TAKEN', '다른 멤버가 쓰고 있는 오너먼트예요.');
  }
}
