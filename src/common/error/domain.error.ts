/**
 * 도메인 규칙 위반. core 는 HTTP 를 모르고, api/support/rest 의 필터가 상태 코드로 바꾼다.
 * code 는 프론트가 분기에 쓰는 안정적인 값이다.
 */
export type DomainErrorKind =
  'bad_request' | 'forbidden' | 'not_found' | 'conflict';

export class DomainError extends Error {
  constructor(
    readonly kind: DomainErrorKind,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}
