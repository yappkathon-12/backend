# A 도메인: 진입·트리 (로그인 · 트리 · 멤버)

기획서의 역할 분담 A 범위입니다: `user`, `tree`, `member`, 테이블 `profiles`, `trees`, `members`, JWT 인증 가드, 멤버·is_open 검사.

## 준비

1. Supabase 대시보드 → Authentication → **Anonymous sign-ins 켜기**
2. 스키마는 `prisma/schema.prisma` + `prisma/migrations/20261219060000_entry_tree/migration.sql`.
   `main` 에 머지되면 CI 가 `prisma migrate deploy` 로 운영 DB 에 적용한다 (AGENTS.md "DB 마이그레이션 (Prisma)").
   SQL 에디터로 직접 적용하지 않는다.
   - migration.sql 1부는 `prisma migrate diff` 생성분, 2부는 Prisma 가 표현 못 하는 체크 제약·트리거·RLS 를 직접 적은 것.
   - 앱 쿼리는 Drizzle 엔티티(`src/infrastructure/persistence/domain/*/entity`)를 쓰므로, 컬럼을 바꾸면 `schema.prisma` 와 엔티티를 같이 고친다.
3. `.env.example` → `.env` 복사 후 `DATABASE_URL`(6543), `DIRECT_URL`(5432), `SUPABASE_URL`, `CORS_ORIGIN` 채우기.
   Vercel 의 Supabase 연동 변수명과 다르니 `DATABASE_URL` = `POSTGRES_URL`, `SUPABASE_URL` = `NEXT_PUBLIC_SUPABASE_URL` 로 넣는다.

## 로그인 (닉네임 = 익명 세션)

- 프론트: `supabase.auth.signInAnonymously({ options: { data: { nickname } } })`
  → `auth.users` insert 트리거가 `profiles` 행을 만든다 (닉네임 2~10자가 아니면 만들지 않음 → `PUT /me`)
- API 호출: `Authorization: Bearer <access_token>`
- 서버는 `@nestjs/authentication` 전역 가드 + `SupabaseJwtProvider` 로 검증한다
  (`SUPABASE_URL/auth/v1/.well-known/jwks.json`, `iss = SUPABASE_URL/auth/v1`, `aud = authenticated`).
  Supabase 프로젝트가 비대칭 서명 키(JWT Signing Keys)를 써야 한다.

## API

| 메서드 | 경로                                 | 설명                                                                                                |
| ------ | ------------------------------------ | --------------------------------------------------------------------------------------------------- |
| GET    | `/health`                            | 헬스체크 (공개)                                                                                     |
| GET    | `/me`                                | 내 세션·프로필. `profile: null` 이면 닉네임 입력 화면으로                                           |
| PUT    | `/me`                                | 닉네임 설정·수정 `{ nickname }` (2~10자)                                                            |
| POST   | `/trees`                             | 트리 만들기 `{ name (1~20자), date: "YYYY-12-24" \| "YYYY-12-25" }`                                 |
| GET    | `/trees`                             | 내가 참여한 트리 목록                                                                               |
| GET    | `/trees/:treeId`                     | 트리 홈 (멤버만): 트리 + 멤버(범례·완주) + 나 + `starOn`                                            |
| GET    | `/trees/:treeId/members`             | 멤버 목록 + 오너먼트 팔레트                                                                         |
| PATCH  | `/trees/:treeId/members/me/ornament` | 내 오너먼트 변경 `{ color, shape }`                                                                 |
| GET    | `/invites/:code`                     | 초대 미리보기 (비로그인 가능). 이미 참여했으면 `joinedTreeId`. OG 이미지용 `ornamentCount`·`starOn` |
| POST   | `/invites/:code/join`                | 참여하기. 이미 멤버면 `joined: false`                                                               |

에러 본문: `{ statusCode, code, message }`

| code                                  | 상태 | 의미                                         |
| ------------------------------------- | ---- | -------------------------------------------- |
| `PROFILE_REQUIRED`                    | 409  | 닉네임 없음 → `PUT /me`                      |
| `TREE_NOT_FOUND` / `INVITE_NOT_FOUND` | 404  |                                              |
| `NOT_MEMBER`                          | 403  |                                              |
| `TREE_CLOSED`                         | 403  | 트리 날짜 다음 날 00:00 KST 이후 (읽기 전용) |
| `TREE_FULL`                           | 409  | 8명 초과                                     |
| `ORNAMENT_TAKEN`                      | 409  | 같은 트리에 같은 색+모양                     |
| `TREE_DATE_PASSED`                    | 400  | 이미 지난 날짜로 생성                        |

인증 실패는 `@nestjs/authentication` 의 401, 요청 형식 오류는 `StandardSchemaValidationPipe`(Zod)의 400.

## 완주·별 (`tree_progress` 뷰)

저장하지 않고 뷰 `tree_progress` 에서 매번 계산한다. 멤버마다 한 행이고, 일정을 하나도 안 넣은 멤버도 나온다.

| 응답 필드                                               | 위치                              | 의미                                                                |
| ------------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------- |
| `progress.confirmed`                                    | 멤버 (`members[]`, `me`)          | 타임테이블 확정 여부 → `false` 면 "타임테이블을 확정해 주세요" 배너 |
| `progress.doneCount`                                    | 멤버                              | 범례의 완료 수 (기록 있는 일정)                                     |
| `progress.totalCount` / `skippedCount` / `plannedCount` | 멤버                              | 전체 / 건너뜀 / 예정 일정 수                                        |
| `progress.finished`                                     | 멤버                              | 완주 배지: 확정 + 예정 일정 0개                                     |
| `starOn`                                                | 트리 (`/trees`, `/trees/:treeId`) | 트리 꼭대기 별                                                      |

- 별 조건: **확정한 멤버가 1명 이상이고 그 전원이 완주**. 미확정 멤버는 별 조건에서 뺀다 (기획서 미결정 사항 → 이렇게 결정).
- 기록 삭제로 일정이 예정으로 돌아가거나, 미확정 멤버가 확정하면서 예정 일정이 생기면 별은 다시 꺼진다.
- 프론트는 `schedule_items`·`records`·`timetables` Realtime 이벤트를 받으면 `GET /trees/:treeId` 를 다시 읽는다.
- 뷰는 `security_invoker` 라 브라우저에서 직접 읽어도 RLS 가 적용된다 (`anon` 은 읽기 불가).

## 규칙이 지켜지는 곳

| 규칙                | API                                    | DB                                      |
| ------------------- | -------------------------------------- | --------------------------------------- |
| 최대 8명            | 트리 행 `for update` 잠금 후 인원 확인 | `members_enforce_limit` 트리거          |
| 색+모양 중복 금지   | 자동 배정 `pickOrnament`               | `unique(tree_id, color, shape)`         |
| 읽기 전용           | `TreeAccessService.assertWritable`     | `is_open()`                             |
| 이름·날짜 변경 금지 | 수정 API 없음                          | `trees_before_write` 트리거             |
| ends_at             | `treeEndsAt()`                         | 트리거가 `date + 1일 00:00 KST` 로 계산 |

RLS 는 읽기 정책만 있고 `anon`/`authenticated` 의 쓰기 권한은 회수했다. 쓰기는 API(DB 직결)만 한다.
`members` 는 Realtime publication 에 추가되어 있다.

## B 도메인에서 쓰는 법

```ts
// timetable.module.ts
@Module({ imports: [MemberModule], ... })

// 서비스
constructor(private readonly access: TreeAccessService) {}
await this.access.assertWritable(treeId, userId); // 멤버 + is_open (쓰기)
await this.access.assertMember(treeId, userId);   // 멤버 (읽기)
```

컨트롤러에서 사용자: `@CurrentUser() user: AuthUser` (`src/api/support/auth/auth-user.ts`).
도메인 에러는 `DomainError`(`src/common/error`)를 상속하면 `DomainErrorFilter` 가 상태 코드로 바꾼다.
RLS 정책에는 `public.is_member(tree_id)`, `public.is_open(tree_id)` 를 쓰면 된다.
