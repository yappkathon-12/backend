import { DomainError } from '../../../../common/error/domain.error.js';

export class RecordNotFoundError extends DomainError {
  constructor() {
    super('not_found', 'RECORD_NOT_FOUND', '기록을 찾을 수 없어요.');
  }
}

export class RecordExistsError extends DomainError {
  constructor() {
    super('conflict', 'RECORD_EXISTS', '이미 기록한 일정이에요.');
  }
}

export class EmptyRecordError extends DomainError {
  constructor() {
    super('bad_request', 'EMPTY_RECORD', '사진이나 글 중 하나는 있어야 해요.');
  }
}

export class InvalidPhotoPathError extends DomainError {
  constructor() {
    super('bad_request', 'INVALID_PHOTO_PATH', '사진 경로가 올바르지 않아요.');
  }
}
