-- =====================================================================
-- A 도메인: 진입·트리 (profiles, trees, members)
-- 1부: prisma migrate diff 로 생성 (schema.prisma 와 같음)
-- 2부: Prisma 가 표현하지 못하는 체크 제약·트리거·헬퍼 함수·RLS·Realtime (직접 작성)
-- =====================================================================

-- CreateTable
CREATE TABLE "profiles" (
    "id" UUID NOT NULL,
    "nickname" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trees" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "ends_at" TIMESTAMPTZ(6) NOT NULL,
    "invite_code" TEXT NOT NULL,
    "owner_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "trees_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "members" (
    "tree_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "ornament_color" TEXT NOT NULL,
    "ornament_shape" TEXT NOT NULL,
    "joined_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "members_pkey" PRIMARY KEY ("tree_id","user_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "trees_invite_code_key" ON "trees"("invite_code");

-- CreateIndex
CREATE INDEX "trees_owner_id_idx" ON "trees"("owner_id");

-- CreateIndex
CREATE INDEX "members_user_id_idx" ON "members"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "members_tree_id_ornament_color_ornament_shape_key" ON "members"("tree_id", "ornament_color", "ornament_shape");

-- AddForeignKey
ALTER TABLE "trees" ADD CONSTRAINT "trees_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "members" ADD CONSTRAINT "members_tree_id_fkey" FOREIGN KEY ("tree_id") REFERENCES "trees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "members" ADD CONSTRAINT "members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- =====================================================================
-- 2부 (직접 작성)
-- profiles.id → auth.users FK 는 두지 않는다: Prisma 가 모르는 스키마라
-- 다음 마이그레이션에서 FK 를 지우는 SQL 이 생길 수 있다.
-- =====================================================================

-- 입력 길이·값 제약 (API 검증과 같은 규칙을 DB 에서도 한 번 더)
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_nickname_check"
  CHECK (char_length(btrim(nickname)) BETWEEN 2 AND 10);
ALTER TABLE "trees" ADD CONSTRAINT "trees_name_check"
  CHECK (char_length(btrim(name)) BETWEEN 1 AND 20);
ALTER TABLE "trees" ADD CONSTRAINT "trees_date_check"
  CHECK (extract(month FROM date) = 12 AND extract(day FROM date) IN (24, 25));
ALTER TABLE "trees" ADD CONSTRAINT "trees_invite_code_check"
  CHECK (invite_code ~ '^[A-Za-z0-9]{8}$');
ALTER TABLE "members" ADD CONSTRAINT "members_ornament_color_check"
  CHECK (ornament_color IN ('red', 'green', 'gold', 'blue', 'purple', 'pink', 'silver', 'white'));
ALTER TABLE "members" ADD CONSTRAINT "members_ornament_shape_check"
  CHECK (ornament_shape IN ('ball', 'star', 'bell', 'heart'));

-- 닉네임 로그인: signInAnonymously({ options: { data: { nickname } } }) 시 profiles 행 생성.
-- 닉네임이 없거나 규칙에 안 맞으면 만들지 않고, 이후 PUT /me 로 설정한다.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nickname text := btrim(coalesce(new.raw_user_meta_data ->> 'nickname', ''));
BEGIN
  IF char_length(v_nickname) BETWEEN 2 AND 10 THEN
    INSERT INTO public.profiles (id, nickname)
    VALUES (new.id, v_nickname)
    ON CONFLICT (id) DO NOTHING;
  END IF;
  RETURN new;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ends_at = 트리 날짜 다음 날 00:00 KST. 이름·날짜는 생성 후 바꿀 수 없다.
CREATE OR REPLACE FUNCTION public.trees_before_write()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF tg_op = 'UPDATE' AND (new.name IS DISTINCT FROM old.name OR new.date IS DISTINCT FROM old.date) THEN
    RAISE EXCEPTION 'tree name/date is immutable' USING errcode = 'check_violation';
  END IF;
  new.ends_at := ((new.date + 1)::timestamp AT TIME ZONE 'Asia/Seoul');
  RETURN new;
END;
$$;

CREATE TRIGGER trees_before_write
  BEFORE INSERT OR UPDATE ON public.trees
  FOR EACH ROW EXECUTE FUNCTION public.trees_before_write();

-- 최대 8명 (API 에서 트리 행을 잠그고 검사하지만 DB 에서도 한 번 더 막는다)
CREATE OR REPLACE FUNCTION public.members_enforce_limit()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  PERFORM 1 FROM public.trees WHERE id = new.tree_id FOR UPDATE;
  IF (SELECT count(*) FROM public.members WHERE tree_id = new.tree_id) >= 8 THEN
    RAISE EXCEPTION 'tree is full' USING errcode = 'check_violation';
  END IF;
  RETURN new;
END;
$$;

CREATE TRIGGER members_enforce_limit
  BEFORE INSERT ON public.members
  FOR EACH ROW EXECUTE FUNCTION public.members_enforce_limit();

-- 공통 헬퍼 (B 도메인 RLS 에서도 사용)
CREATE OR REPLACE FUNCTION public.is_member(p_tree_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.members
    WHERE tree_id = p_tree_id AND user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_open(p_tree_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.trees
    WHERE id = p_tree_id AND now() < ends_at
  );
$$;

-- 같은 트리 멤버인지 (profiles 읽기 정책용)
CREATE OR REPLACE FUNCTION public.shares_tree_with(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.members me
    JOIN public.members other ON other.tree_id = me.tree_id
    WHERE me.user_id = auth.uid() AND other.user_id = p_user_id
  );
$$;

REVOKE ALL ON FUNCTION public.is_member(uuid), public.is_open(uuid), public.shares_tree_with(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_member(uuid), public.is_open(uuid), public.shares_tree_with(uuid) TO authenticated, service_role;

-- RLS: 읽기 정책만 (쓰기 정책 없음 → 쓰기는 API 만)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trees    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.members  ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles: 본인 또는 같은 트리 멤버 읽기"
  ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.shares_tree_with(id));

CREATE POLICY "trees: 멤버 읽기"
  ON public.trees FOR SELECT TO authenticated
  USING (public.is_member(id));

CREATE POLICY "members: 같은 트리 멤버 읽기"
  ON public.members FOR SELECT TO authenticated
  USING (public.is_member(tree_id));

-- 브라우저(anon/authenticated)는 쓰기 권한 자체를 없앤다
REVOKE INSERT, UPDATE, DELETE ON public.profiles, public.trees, public.members FROM anon, authenticated;

-- Realtime: members 변경(새 멤버 참여, 오너먼트 변경)을 트리 홈에 전파
ALTER PUBLICATION supabase_realtime ADD TABLE public.members;
