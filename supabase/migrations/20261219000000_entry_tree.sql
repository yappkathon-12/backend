-- =====================================================================
-- A 도메인: 진입·트리 (profiles, trees, members)
-- - 모든 테이블 RLS ON, 쓰기 정책 없음 → 쓰기는 NestJS API(DB 직결)만
-- - 읽기 정책은 Realtime 구독이 같은 트리 멤버 것만 받도록 둔다
-- =====================================================================

-- ---------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  nickname   text not null check (char_length(btrim(nickname)) between 2 and 10),
  created_at timestamptz not null default now()
);

-- signInAnonymously({ options: { data: { nickname } } }) 시 profiles 행 생성.
-- 닉네임이 없거나 규칙에 안 맞으면 만들지 않고, 이후 PUT /me 로 설정한다.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nickname text := btrim(coalesce(new.raw_user_meta_data ->> 'nickname', ''));
begin
  if char_length(v_nickname) between 2 and 10 then
    insert into public.profiles (id, nickname)
    values (new.id, v_nickname)
    on conflict (id) do nothing;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- trees
-- ---------------------------------------------------------------------
create table public.trees (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(btrim(name)) between 1 and 20),
  date        date not null check (extract(month from date) = 12 and extract(day from date) in (24, 25)),
  ends_at     timestamptz not null,
  invite_code text not null unique check (invite_code ~ '^[A-Za-z0-9]{8}$'),
  owner_id    uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now()
);

create index trees_owner_id_idx on public.trees (owner_id);

-- ends_at = 트리 날짜 다음 날 00:00 KST. 이름·날짜는 생성 후 바꿀 수 없다.
create or replace function public.trees_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and (new.name is distinct from old.name or new.date is distinct from old.date) then
    raise exception 'tree name/date is immutable' using errcode = 'check_violation';
  end if;
  new.ends_at := ((new.date + 1)::timestamp at time zone 'Asia/Seoul');
  return new;
end;
$$;

create trigger trees_before_write
  before insert or update on public.trees
  for each row execute function public.trees_before_write();

-- ---------------------------------------------------------------------
-- members
-- ---------------------------------------------------------------------
create table public.members (
  tree_id        uuid not null references public.trees (id) on delete cascade,
  user_id        uuid not null references public.profiles (id) on delete cascade,
  ornament_color text not null check (ornament_color in ('red', 'green', 'gold', 'blue', 'purple', 'pink', 'silver', 'white')),
  ornament_shape text not null check (ornament_shape in ('ball', 'star', 'bell', 'heart')),
  joined_at      timestamptz not null default now(),
  primary key (tree_id, user_id),
  unique (tree_id, ornament_color, ornament_shape)
);

create index members_user_id_idx on public.members (user_id);

-- 최대 8명 (API 에서 트리 행을 잠그고 검사하지만 DB 에서도 한 번 더 막는다)
create or replace function public.members_enforce_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform 1 from public.trees where id = new.tree_id for update;
  if (select count(*) from public.members where tree_id = new.tree_id) >= 8 then
    raise exception 'tree is full' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger members_enforce_limit
  before insert on public.members
  for each row execute function public.members_enforce_limit();

-- ---------------------------------------------------------------------
-- 공통 헬퍼 (B 도메인 RLS 에서도 사용)
-- ---------------------------------------------------------------------
create or replace function public.is_member(p_tree_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.members
    where tree_id = p_tree_id and user_id = auth.uid()
  );
$$;

create or replace function public.is_open(p_tree_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.trees
    where id = p_tree_id and now() < ends_at
  );
$$;

-- 같은 트리 멤버인지 (profiles 읽기 정책용)
create or replace function public.shares_tree_with(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.members me
    join public.members other on other.tree_id = me.tree_id
    where me.user_id = auth.uid() and other.user_id = p_user_id
  );
$$;

revoke all on function public.is_member(uuid), public.is_open(uuid), public.shares_tree_with(uuid) from public, anon;
grant execute on function public.is_member(uuid), public.is_open(uuid), public.shares_tree_with(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------
-- RLS: 읽기 정책만 (쓰기 정책 없음)
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.trees    enable row level security;
alter table public.members  enable row level security;

create policy "profiles: 본인 또는 같은 트리 멤버 읽기"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.shares_tree_with(id));

create policy "trees: 멤버 읽기"
  on public.trees for select to authenticated
  using (public.is_member(id));

create policy "members: 같은 트리 멤버 읽기"
  on public.members for select to authenticated
  using (public.is_member(tree_id));

-- 브라우저(anon/authenticated)는 쓰기 권한 자체를 없앤다
revoke insert, update, delete on public.profiles, public.trees, public.members from anon, authenticated;

-- ---------------------------------------------------------------------
-- Realtime: members 변경(새 멤버 참여, 오너먼트 변경)을 트리 홈에 전파
-- ---------------------------------------------------------------------
alter publication supabase_realtime add table public.members;
