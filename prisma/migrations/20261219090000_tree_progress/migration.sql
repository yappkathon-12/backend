-- =====================================================================
-- A 도메인: 완주·별 계산 뷰 tree_progress
-- 저장하지 않고 매번 계산한다. Prisma 는 뷰를 관리하지 않으므로 직접 작성.
--
-- 멤버마다 한 행:
--   finished = 확정됨 AND 예정(planned) 일정 0개          → 완주 배지
--   star_on  = 확정한 멤버가 1명 이상 AND 그 전원이 finished → 트리 꼭대기 별
-- 미확정 멤버(일정을 하나도 안 넣어 timetables 행이 없는 멤버 포함)는 별 조건에서 뺀다.
-- =====================================================================

CREATE VIEW public.tree_progress
WITH (security_invoker = true) AS
WITH per_member AS (
  SELECT
    m.tree_id,
    m.user_id,
    (t.confirmed_at IS NOT NULL) AS confirmed,
    count(s.id)::int                                          AS total_count,
    (count(s.id) FILTER (WHERE s.status = 'done'))::int       AS done_count,
    (count(s.id) FILTER (WHERE s.status = 'skipped'))::int    AS skipped_count,
    (count(s.id) FILTER (WHERE s.status = 'planned'))::int    AS planned_count
  FROM public.members m
  LEFT JOIN public.timetables t
    ON t.tree_id = m.tree_id AND t.user_id = m.user_id
  LEFT JOIN public.schedule_items s
    ON s.timetable_id = t.id
  GROUP BY m.tree_id, m.user_id, t.confirmed_at
)
SELECT
  tree_id,
  user_id,
  confirmed,
  total_count,
  done_count,
  skipped_count,
  planned_count,
  (confirmed AND planned_count = 0) AS finished,
  coalesce(
    bool_and(confirmed AND planned_count = 0) FILTER (WHERE confirmed)
      OVER (PARTITION BY tree_id),
    false
  ) AS star_on
FROM per_member;

-- security_invoker: 브라우저(authenticated)가 읽으면 members·timetables·schedule_items 의
-- RLS 가 그대로 적용된다(남의 미확정 타임테이블은 미확정으로 보인다). API 는 RLS 밖에서 읽는다.
REVOKE ALL ON public.tree_progress FROM anon, public;
GRANT SELECT ON public.tree_progress TO authenticated, service_role;
