import { DomainError } from '../../../../common/error/domain.error.js';

export class ProfileRequiredError extends DomainError {
  constructor() {
    super('conflict', 'PROFILE_REQUIRED', '닉네임을 먼저 정해 주세요.');
  }
}
