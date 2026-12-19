# B 도메인: 일정·기록 (타임테이블 · 기록 · 댓글)

기획서의 역할 분담 B 범위입니다: `timetable`, `record`, `comment`, 테이블 `timetables`, `schedule_items`, `records`, `comments`, 일정·기록 트리거, `record-photos` 버킷과 signed URL.
모든 API 는 로그인이 필요하고, 권한은 A 의 `TreeAccessService`(멤버·is_open)로 검사합니다.

## 준비

- 스키마: `prisma/schema.prisma` + `prisma/migrations/20261219063000_schedule_record/migration.sql`. `main` 에 머지되면 CI 가 운영 DB 에 적용합니다.
- 사진: 마이그레이션이 비공개 버킷 `record-photos`(5MB, JPEG)를 만듭니다. API 는 `SUPABASE_SERVICE_ROLE_KEY` 로 Storage 를 부릅니다.

## API

| 메서드 | 경로 | 설명 |
| --- | --- | --- |
| GET | `/trees/:treeId/timetables` | 타임테이블 뷰. 내 것(미확정·빈 것이어도)이 맨 앞, 그다음 확정된 멤버 것 참여순 |
| POST | `/trees/:treeId/schedule-items` | 일정 추가 `{ startTime: "14:00", title, place?, memo? }` |
| PATCH | `/trees/:treeId/schedule-items/:itemId` | 보낸 필드만 수정. 건너뜀 `{ status: "skipped" }`, 되돌리기 `{ status: "planned" }` |
| DELETE | `/trees/:treeId/schedule-items/:itemId` | 일정 삭제 (204) |
| POST | `/trees/:treeId/timetable/confirm` | 확정. 이후 멤버 모두에게 보인다 |
| POST | `/trees/:treeId/record-photos` | 사진 업로드 URL `{ path, uploadUrl, token }` |
| GET | `/trees/:treeId/records` | 트리 뷰 오너먼트 목록 (사진 URL 없음, `hasPhoto` 만) |
| POST | `/schedule-items/:itemId/record` | 기록 남기기 `{ body?, photoPath? }` → 일정 done + 오너먼트 |
| GET | `/records/:recordId` | 기록 상세 (사진은 1시간짜리 `photoUrl`) |
| PATCH | `/records/:recordId` | 보낸 필드만 수정, `null` 은 지우기 |
| DELETE | `/records/:recordId` | 오너먼트가 빠지고 일정은 planned 로 (204) |
| GET | `/records/:recordId/comments` | 댓글 목록 (오래된 순) |
| POST | `/records/:recordId/comments` | 댓글 `{ body }` (1~200자) |
| DELETE | `/comments/:commentId` | 본인 댓글 삭제 (204) |

입력 규칙: `startTime` 은 10분 단위 `HH:MM`(트리 날짜의 KST), 제목 1~20자, 장소 30자, 메모 50자, 기록 글 300자. 선택 글은 빈 문자열을 보내면 지워집니다.

### 사진 올리기

1. `POST /trees/:treeId/record-photos` → `{ path, uploadUrl, token }`
2. 긴 변 1600px JPEG 로 줄여 `uploadUrl` 에 `PUT` (또는 supabase-js `storage.from('record-photos').uploadToSignedUrl(path, token, file)`)
3. `POST /schedule-items/:itemId/record` 에 `{ photoPath: path, body? }`

사진을 바꾸거나 빼거나 기록을 지우면 옛 사진은 API 가 지웁니다.

## 에러

본문은 A 와 같은 `{ statusCode, code, message }` 입니다. A 의 `NOT_MEMBER`, `TREE_NOT_FOUND`, `TREE_CLOSED` 도 그대로 옵니다.

| code | 상태 | 의미 |
| --- | --- | --- |
| `NOT_OWNER` | 403 | 남의 일정·기록·댓글 |
| `SCHEDULE_ITEM_NOT_FOUND` / `RECORD_NOT_FOUND` / `COMMENT_NOT_FOUND` | 404 | |
| `SCHEDULE_TIME_TAKEN` | 409 | 같은 시작 시각이 이미 있음 |
| `TOO_MANY_SCHEDULE_ITEMS` | 409 | 일정 10개 초과 |
| `LAST_SCHEDULE_ITEM` | 409 | 확정한 타임테이블의 마지막 일정 삭제 |
| `ITEM_HAS_RECORD` | 409 | 기록이 있는 일정을 지우거나 건너뜀 → 기록부터 지운다 |
| `RECORD_EXISTS` | 409 | 이미 기록한 일정 |
| `EMPTY_TIMETABLE` | 400 | 일정 없이 확정 |
| `EMPTY_RECORD` | 400 | 사진·글 둘 다 없음 |
| `INVALID_PHOTO_PATH` | 400 | 업로드 URL 로 받은 본인 경로가 아님 |

## 규칙이 지켜지는 곳

| 규칙 | API | DB |
| --- | --- | --- |
| 일정 10개 | 타임테이블 행 잠금 후 개수 확인 | `schedule_items_before_insert` 트리거 |
| 같은 시각 금지 | unique 위반 → `SCHEDULE_TIME_TAKEN` | `unique(timetable_id, start_at)` |
| 일정 상태 done/planned | 직접 바꾸지 않음 | `records_sync_item_status` 트리거 |
| 오너먼트 자리 | | `records_before_insert`: 비어 있는 가장 작은 번호(1부터), 트리 행 잠금 |
| tree_id 일치 | | 트리거가 상위 행에서 다시 채움 |
| 사진·글 하나 이상 | `toRecordContent` | `records_content_check` |
| 읽기 전용 | `assertWritable` (댓글 삭제 포함) | |

## Realtime

`timetables`, `schedule_items`, `records`, `comments` 가 publication 에 들어 있고, 읽기 RLS 를 따릅니다(미확정 타임테이블은 본인만). 트리 홈은 `tree_id=eq.<id>` 필터로 구독합니다.
DELETE 이벤트는 필터가 걸리지 않고 기본 키만 오므로, 모르는 id 는 무시하면 됩니다.

## 미결정 사항 처리

- 확정 뒤 일정 추가: 기획서 3장 "확정 전후 언제든 추가·수정·삭제"를 따라 허용합니다. 단, 확정한 타임테이블의 마지막 일정은 지울 수 없습니다(완료 기준: 일정 1개 이상).
- 완주·별(`tree_progress`)은 A 범위라 여기서는 만들지 않았습니다. 필요한 데이터(`timetables.confirmed_at`, `schedule_items.status`)는 준비되어 있습니다.
