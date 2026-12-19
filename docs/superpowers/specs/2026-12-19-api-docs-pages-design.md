# API 문서를 코드에서 생성해 GitHub Pages에 배포

## 의도

프론트 개발자가 백엔드 API 스펙(경로, 요청 바디, 응답 모양)을 확인하는 웹페이지가 필요하다.
지금은 `docs/entry-tree.md`, `docs/schedule-record.md`에 사람이 표를 적는다. 코드가 바뀌어도 문서는 따라오지 않는다.
API를 추가·수정·삭제하면 사람이 손대지 않아도 문서가 최신이 되어야 한다.

## 목표

- `main`에 머지될 때마다 코드에서 OpenAPI 문서를 생성해 `https://yappkathon-12.github.io/backend/`에 Swagger UI로 게시한다.
- 경로, 경로 파라미터, 요청 바디, 성공 응답 모양, 인증 필요 여부가 문서에 나온다.
- 응답 스키마가 빠진 엔드포인트가 생기면 CI(`npm test`)가 실패한다. 문서가 코드와 어긋날 수 없게 한다.

## 비목표

- 문서 페이지에서 API를 직접 호출하는 기능(Try it out). 읽기 전용으로 둔다. 그래서 github.io용 CORS 설정은 하지 않는다.
- 운영 서버에 `/docs` 경로를 여는 것.
- PR마다 미리보기 문서를 배포하는 것.
- 엔드포인트별 에러 코드 목록. 공통 에러 본문 `{ statusCode, code, message }`만 스키마로 두고, 코드 표는 기존 `docs/*.md`에 남긴다.

## 하면 안 되는 것

- 사람이 고쳐야만 맞아지는 문서(손으로 쓴 OpenAPI 파일 등).
- CI에 실제 비밀값(DB URL, Supabase 키)을 쓰는 것. 문서 생성에는 가짜 값만 쓴다.
- Vercel 런타임 동작이 바뀌는 것. Swagger는 데코레이터와 생성 스크립트에서만 쓴다.

## 제약

- NestJS 12, zod 4. 요청 바디는 이미 `@Body({ schema: zodSchema })`로 검증한다.
- `@nestjs/swagger` 12.1.x는 Standard Schema(zod)를 지원한다. 요청 바디는 `@Body({ schema })`에서, 응답은 `@ApiResponse({ standardSchema })`에서 스키마를 읽는다.
- 응답 타입은 지금 `interface`라 런타임에 정보가 없다.
- 저장소는 공개(`yappkathon-12/backend`)이고 Pages는 아직 꺼져 있다. 기본 브랜치는 `main`이고, CI는 `.github/workflows/ci.yml`(test → Vercel deploy)이다.
- 커밋, 푸시, PR, Pages 활성화는 사용자에게 따로 허락받는다.

## 검토한 방법

| 방법 | 장단점 | 결정 |
| --- | --- | --- |
| A. 코드에서 OpenAPI 생성 + Swagger UI를 Pages로 | 처음에 응답 DTO와 컨트롤러를 한 번 손봐야 한다. 이후에는 코드가 곧 문서다 | **선택**. 응답 모양을 코드에서 뽑는 방법은 이것뿐이다 |
| B. 기존 `docs/*.md`를 Pages로 게시하고, 컨트롤러가 바뀌면 문서 변경을 CI에서 강제 | 코드 변경은 거의 없다. 다만 문서 내용이 틀려도 막지 못한다 | 제외 |
| C. OpenAPI 파일을 손으로 작성하고 CI로 경로만 대조 | A보다 수고가 많고 정확도는 낮다 | 제외 |

## 결정한 설계

1. **응답 DTO**: `dto/response/*.ts`의 `interface`를 zod 스키마로 바꾸고, 타입은 `z.infer`(또는 `z.output`)로 뽑는다. 타입 이름과 `to*Response` 함수 시그니처는 그대로 둔다. 날짜는 지금처럼 ISO 문자열이다.
2. **컨트롤러**: 각 핸들러에 성공 응답 스키마를 붙인다(`@ApiOkResponse` / `@ApiCreatedResponse` / `@ApiNoContentResponse`). 컨트롤러마다 `@ApiTags`로 묶는다.
   - **인증 표시는 손으로 붙이지 않는다** *(설계자 판단)*. 전역 가드가 기본으로 로그인을 요구하고, 예외는 `@Public()`(`/health`)과 `@Authenticate({ optional: true })`(`GET /invites/:code`, 비로그인 가능)뿐이다. 생성 단계에서 이 메타데이터를 읽어 표시한다: 기본은 Bearer 필수, `@Public`은 보안 없음, optional은 "로그인 선택"(`security: [{}, { bearer: [] }]`)으로 둔다. 그래야 공개 라우트가 새로 생겨도 문서가 맞다.
   - **`GET /` (`AppController`)는 샘플이라 문서에서 뺀다** *(설계자 판단)*: `@ApiExcludeController()`.
3. **생성 스크립트**: 앱을 listen 없이 만들어 `SwaggerModule.createDocument`로 `openapi.json`을 파일에 쓴다. 문서 제목, 설명(로그인 흐름 요약, 공통 에러 본문, `docs/*.md` 링크), Bearer 보안 스킴은 `DocumentBuilder`로 넣는다.
4. **누락 방지 테스트**: 생성된 문서의 모든 operation에 2xx 응답이 있는지, 204가 아니면 그 응답에 스키마가 있는지 검사하는 테스트를 기존 `npm test`에 넣는다.
5. **배포**: `main` push에서 운영 배포(`ci.yml`의 `deploy` job: 마이그레이션 → Vercel)가 성공한 뒤에만 *(설계자 판단: 프론트는 운영 API를 부르므로 문서는 운영 기준이어야 한다. 마이그레이션이나 배포가 실패하면 문서도 갱신하지 않는다)* `openapi.json`과 Swagger UI 정적 페이지(`swagger-ui-dist`, Try it out 끔)를 `actions/upload-pages-artifact` → `actions/deploy-pages`로 올린다. Pages 소스는 "GitHub Actions"로 설정한다(1회, 사용자 허락 후).
6. 기존 `docs/*.md`는 그대로 두고 Swagger 설명에서 링크한다.

## 빌더에게 맡기는 것

- 첫 단계로 `@nestjs/swagger` 12.1.x가 이 코드의 zod 스키마(`@Body({ schema })`, `.transform`이 있는 `optionalText` 포함)를 실제로 어떤 OpenAPI로 바꾸는지 확인한다. 기대와 다르면 진행 전에 보고한다.
- 문서 생성용 가짜 env는 `vitest.config.e2e.ts`의 방식을 따른다.

- 생성 스크립트의 위치와 실행 방식(`nest build` 뒤 `node dist/...` 또는 다른 방식).
- 문서 생성 시 DB, Supabase 등 외부 연결이 생기지 않게 하는 방법(가짜 env, 모듈 구성 등). 외부 연결 없이 생성되어야 한다.
- 배포 job을 `ci.yml`에 넣을지 별도 워크플로로 둘지. 단, 테스트를 통과한 `main` 커밋만 배포해야 한다.
- Swagger UI 페이지의 세부 구성.
