import { DomainError } from '../../../../common/error/domain.error.js';

export class ScheduleItemNotFoundError extends DomainError {
  constructor() {
    super('not_found', 'SCHEDULE_ITEM_NOT_FOUND', '일정을 찾을 수 없어요.');
  }
}

export class ScheduleTimeTakenError extends DomainError {
  constructor() {
    super('conflict', 'SCHEDULE_TIME_TAKEN', '같은 시각에 이미 일정이 있어요.');
  }
}

export class TooManyScheduleItemsError extends DomainError {
  constructor() {
    super('conflict', 'TOO_MANY_SCHEDULE_ITEMS', '일정은 10개까지 넣을 수 있어요.');
  }
}

export class EmptyTimetableError extends DomainError {
  constructor() {
    super('bad_request', 'EMPTY_TIMETABLE', '일정을 1개 이상 넣어 주세요.');
  }
}

/** 확정된 타임테이블에는 일정이 1개 이상 있어야 한다 (기획서 3. 완료 기준) */
export class LastScheduleItemError extends DomainError {
  constructor() {
    super(
      'conflict',
      'LAST_SCHEDULE_ITEM',
      '확정한 타임테이블의 마지막 일정은 지울 수 없어요.',
    );
  }
}

/** 기록이 있는 일정은 지우거나 상태를 바꿀 수 없다. 오너먼트가 모르게 사라지지 않도록 기록부터 지운다. */
export class ItemHasRecordError extends DomainError {
  constructor() {
    super('conflict', 'ITEM_HAS_RECORD', '기록을 먼저 지워 주세요.');
  }
}
