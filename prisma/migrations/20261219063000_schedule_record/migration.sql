-- =====================================================================
-- B 도메인: 일정·기록 (timetables, schedule_items, records, comments)
-- 1부: prisma migrate diff 로 생성 (schema.prisma 와 같음)
-- 2부: Prisma 가 표현하지 못하는 체크 제약·트리거·RLS·Realtime·Storage 버킷 (직접 작성)
-- =====================================================================
-- CreateTable
CREATE TABLE "timetables" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tree_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "confirmed_at" TIMESTAMPTZ(6),

    CONSTRAINT "timetables_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "schedule_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "timetable_id" UUID NOT NULL,
    "tree_id" UUID NOT NULL,
    "start_at" TIMESTAMPTZ(6) NOT NULL,
    "title" TEXT NOT NULL,
    "place" TEXT,
    "memo" TEXT,
    "status" TEXT NOT NULL DEFAULT 'planned',

    CONSTRAINT "schedule_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "records" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "item_id" UUID NOT NULL,
    "tree_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "body" TEXT,
    "photo_path" TEXT,
    "ornament_slot" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "comments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "record_id" UUID NOT NULL,
    "tree_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "comments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "timetables_tree_id_user_id_key" ON "timetables"("tree_id", "user_id");

-- CreateIndex
CREATE INDEX "schedule_items_tree_id_idx" ON "schedule_items"("tree_id");

-- CreateIndex
CREATE UNIQUE INDEX "schedule_items_timetable_id_start_at_key" ON "schedule_items"("timetable_id", "start_at");

-- CreateIndex
CREATE UNIQUE INDEX "records_item_id_key" ON "records"("item_id");

-- CreateIndex
CREATE UNIQUE INDEX "records_tree_id_ornament_slot_key" ON "records"("tree_id", "ornament_slot");

-- CreateIndex
CREATE INDEX "comments_record_id_idx" ON "comments"("record_id");

-- CreateIndex
CREATE INDEX "comments_tree_id_idx" ON "comments"("tree_id");

-- AddForeignKey
ALTER TABLE "timetables" ADD CONSTRAINT "timetables_tree_id_user_id_fkey" FOREIGN KEY ("tree_id", "user_id") REFERENCES "members"("tree_id", "user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedule_items" ADD CONSTRAINT "schedule_items_timetable_id_fkey" FOREIGN KEY ("timetable_id") REFERENCES "timetables"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedule_items" ADD CONSTRAINT "schedule_items_tree_id_fkey" FOREIGN KEY ("tree_id") REFERENCES "trees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "records" ADD CONSTRAINT "records_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "schedule_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "records" ADD CONSTRAINT "records_tree_id_fkey" FOREIGN KEY ("tree_id") REFERENCES "trees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "records" ADD CONSTRAINT "records_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comments" ADD CONSTRAINT "comments_record_id_fkey" FOREIGN KEY ("record_id") REFERENCES "records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comments" ADD CONSTRAINT "comments_tree_id_fkey" FOREIGN KEY ("tree_id") REFERENCES "trees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comments" ADD CONSTRAINT "comments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;



-- =====================================================================
-- 2부 (직접 작성)
-- =====================================================================

-- 입력 길이·값 제약 (API 검증과 같은 규칙을 DB 에서도 한 번 더)
ALTER TABLE "schedule_items" ADD CONSTRAINT "schedule_items_title_check"
  CHECK (char_length(btrim(title)) BETWEEN 1 AND 20);
ALTER TABLE "schedule_items" ADD CONSTRAINT "schedule_items_place_check"
  CHECK (place IS NULL OR char_length(place) <= 30);
ALTER TABLE "schedule_items" ADD CONSTRAINT "schedule_items_memo_check"
  CHECK (memo IS NULL OR char_length(memo) <= 50);
ALTER TABLE "schedule_items" ADD CONSTRAINT "schedule_items_status_check"
  CHECK (status IN ('planned', 'done', 'skipped'));
ALTER TABLE "schedule_items" ADD CONSTRAINT "schedule_items_start_at_check"
  CHECK (extract(epoch FROM start_at)::bigint % 600 = 0);
ALTER TABLE "records" ADD CONSTRAINT "records_body_check"
  CHECK (body IS NULL OR char_length(btrim(body)) BETWEEN 1 AND 300);
ALTER TABLE "records" ADD CONSTRAINT "records_content_check"
  CHECK (body IS NOT NULL OR photo_path IS NOT NULL);
ALTER TABLE "comments" ADD CONSTRAINT "comments_body_check"
  CHECK (char_length(btrim(body)) BETWEEN 1 AND 200);

-- 일정: tree_id 를 상위 타임테이블에서 채우고, 타임테이블당 10개를 넘지 못하게 한다
CREATE OR REPLACE FUNCTION public.schedule_items_before_insert()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  SELECT tree_id INTO new.tree_id FROM public.timetables WHERE id = new.timetable_id FOR UPDATE;
  IF (SELECT count(*) FROM public.schedule_items WHERE timetable_id = new.timetable_id) >= 10 THEN
    RAISE EXCEPTION 'too many schedule items' USING errcode = 'check_violation';
  END IF;
  RETURN new;
END;
$$;

CREATE TRIGGER schedule_items_before_insert
  BEFORE INSERT ON public.schedule_items
  FOR EACH ROW EXECUTE FUNCTION public.schedule_items_before_insert();

-- 기록: tree_id 를 일정에서 채우고, 비어 있는 가장 작은 오너먼트 자리(1부터)를 준다
CREATE OR REPLACE FUNCTION public.records_before_insert()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  SELECT tree_id INTO new.tree_id FROM public.schedule_items WHERE id = new.item_id;
  -- 같은 트리에 동시에 기록해도 자리가 겹치지 않게 트리 행을 잠근다
  PERFORM 1 FROM public.trees WHERE id = new.tree_id FOR UPDATE;
  new.ornament_slot := (
    SELECT min(s)
    FROM generate_series(1, (SELECT count(*) FROM public.records WHERE tree_id = new.tree_id)::int + 1) AS s
    WHERE NOT EXISTS (
      SELECT 1 FROM public.records r WHERE r.tree_id = new.tree_id AND r.ornament_slot = s
    )
  );
  RETURN new;
END;
$$;

CREATE TRIGGER records_before_insert
  BEFORE INSERT ON public.records
  FOR EACH ROW EXECUTE FUNCTION public.records_before_insert();

-- 기록이 생기면 일정은 완료, 지워지면 예정으로 돌아간다
CREATE OR REPLACE FUNCTION public.records_sync_item_status()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF tg_op = 'INSERT' THEN
    UPDATE public.schedule_items SET status = 'done' WHERE id = new.item_id;
  ELSE
    UPDATE public.schedule_items SET status = 'planned' WHERE id = old.item_id AND status = 'done';
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER records_sync_item_status
  AFTER INSERT OR DELETE ON public.records
  FOR EACH ROW EXECUTE FUNCTION public.records_sync_item_status();

-- 타임테이블 읽기: 본인 것, 또는 확정된 같은 트리 멤버 것 (schedule_items 정책에서도 사용)
CREATE OR REPLACE FUNCTION public.can_read_timetable(p_timetable_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.timetables t
    WHERE t.id = p_timetable_id
      AND (t.user_id = auth.uid() OR (t.confirmed_at IS NOT NULL AND public.is_member(t.tree_id)))
  );
$$;

REVOKE ALL ON FUNCTION public.can_read_timetable(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.can_read_timetable(uuid) TO authenticated, service_role;

-- RLS: 읽기 정책만 (쓰기 정책 없음 → 쓰기는 API 만)
ALTER TABLE public.timetables     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.records        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments       ENABLE ROW LEVEL SECURITY;

CREATE POLICY "timetables: 본인 또는 확정된 멤버 것 읽기"
  ON public.timetables FOR SELECT TO authenticated
  USING (public.can_read_timetable(id));

CREATE POLICY "schedule_items: 상위 타임테이블을 읽을 수 있으면 읽기"
  ON public.schedule_items FOR SELECT TO authenticated
  USING (public.can_read_timetable(timetable_id));

CREATE POLICY "records: 멤버 읽기"
  ON public.records FOR SELECT TO authenticated
  USING (public.is_member(tree_id));

CREATE POLICY "comments: 멤버 읽기"
  ON public.comments FOR SELECT TO authenticated
  USING (public.is_member(tree_id));

REVOKE INSERT, UPDATE, DELETE ON public.timetables, public.schedule_items, public.records, public.comments FROM anon, authenticated;

-- Realtime: 트리 홈이 tree_id 필터로 구독한다 (timetables 는 확정 반영용)
ALTER PUBLICATION supabase_realtime ADD TABLE public.timetables, public.schedule_items, public.records, public.comments;

-- 기록 사진: 비공개 버킷. 브라우저는 API 가 준 signed URL 로만 올리고 본다 (storage RLS 정책 없음)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('record-photos', 'record-photos', false, 5242880, ARRAY['image/jpeg'])
ON CONFLICT (id) DO NOTHING;
