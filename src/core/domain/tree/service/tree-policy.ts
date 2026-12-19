/** 트리 날짜: 12/24 또는 12/25 (YYYY-12-24 | YYYY-12-25) */
export const TREE_DATE_PATTERN = /^\d{4}-12-(24|25)$/;

/** 방장 포함 최대 인원 */
export const MAX_MEMBERS = 8;

/** ends_at = 트리 날짜 다음 날 00:00 KST (DB 트리거와 같은 규칙). 이때부터 읽기 전용. */
export function treeEndsAt(date: string): Date {
  const start = new Date(`${date}T00:00:00+09:00`);
  return new Date(start.getTime() + 24 * 60 * 60 * 1000);
}
