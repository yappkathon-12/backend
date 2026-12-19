/** Drizzle 은 드라이버 에러를 감싸므로 cause 를 따라가며 Postgres 에러 코드를 찾는다. */
export function hasPgCode(error: unknown, code: string): boolean {
  for (
    let e = error as { code?: unknown; cause?: unknown } | undefined;
    e;
    e = e.cause as typeof e
  ) {
    if (e.code === code) return true;
  }
  return false;
}

export const PG_UNIQUE_VIOLATION = '23505';
export const PG_CHECK_VIOLATION = '23514';
