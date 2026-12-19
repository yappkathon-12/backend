# API 문서 GitHub Pages 배포 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 코드에서 OpenAPI 문서를 생성해, 운영 배포가 성공할 때마다 GitHub Pages(Swagger UI, 읽기 전용)에 올린다.

**Architecture:** `@nestjs/swagger` 12가 zod(Standard Schema)를 읽어 요청 바디를 만들고, 응답 DTO를 zod 스키마로 바꿔 `@Api*Response({ standardSchema })`로 응답을 만든다. 인증 표시는 `@nestjs/authentication`의 라우트 메타데이터를 읽어 생성 후 문서에 덧쓴다. 빌드된 앱을 listen 없이 띄워 `openapi.json`과 `index.html`을 쓰고, CI의 `deploy` job 뒤에 Pages로 올린다.

**Tech Stack:** NestJS 12, `@nestjs/swagger@^12.1.3`, zod 4, vitest, GitHub Actions(`actions/upload-pages-artifact@v3`, `actions/deploy-pages@v4`), Swagger UI(CDN `swagger-ui-dist@5`)

**Spec:** `docs/superpowers/specs/2026-12-19-api-docs-pages-design.md`

## Global Constraints

- 워크트리 `/Users/jeongjiwon/IdeaProjects/backend-worktrees/api-docs-pages`(브랜치 `api-docs-pages`)에서만 작업한다. **커밋·푸시·PR·Pages 활성화는 사용자 요청 전 금지.** 각 Task의 "Commit" 단계는 "커밋 메시지 제안"으로 대신한다.
- 문서 생성은 외부 연결 없이 한다. env는 `vitest.config.e2e.ts`와 같은 가짜 값(`DATABASE_URL=postgresql://test:test@localhost:5432/test`, `SUPABASE_URL=http://localhost:54321`).
- Vercel 런타임 동작은 바뀌지 않는다. 운영 서버에 `/docs`를 열지 않는다.
- Try it out 끔(`supportedSubmitMethods: []`). github.io CORS 설정 없음.
- 응답 타입 이름과 `to*Response` 시그니처는 그대로 둔다(타입만 `z.infer`로).
- 검증 명령: `npm run lint`, `npm run build`, `npm test`, `npm run test:e2e` 모두 통과.

## Review Focus

1. **응답 스키마와 실제 응답의 어긋남**: zod 스키마에서 뽑은 타입을 `to*Response`의 반환 타입으로 쓰므로 tsc가 막는다. Task 2에서 `interface`를 남기지 않았는지 확인한다.
2. **새 엔드포인트에 응답 스키마를 빠뜨림**: Task 2의 누락 방지 테스트가 막는다.
3. **새 공개/선택 로그인 라우트**: Task 1 테스트가 `/health`(없음), `GET /invites/{code}`(선택), 나머지(필수)를 고정한다. 라이브러리가 메타데이터 키를 바꾸면 이 테스트가 깨진다.
4. **문서 생성이 외부에 연결하려 함**(DB, JWKS): Task 3에서 네트워크 없는 가짜 env로 생성이 끝나는지 확인한다.
5. **`nullable`·`transform` 필드**: `optionalText`는 요청 쪽에서 `nullable string, maxLength`로 나오는 것을 스파이크로 확인했다. 응답의 `string | null`은 `z.string().nullable()`로 쓴다.

---

### Task 1: 문서 생성 함수와 인증 표시

**Files:**
- Modify: `package.json` (`@nestjs/swagger` 의존성 — 이미 설치됨)
- Create: `src/api/support/openapi/openapi-document.ts`
- Modify: `src/app.controller.ts` (`@ApiExcludeController()`)
- Test: `test/openapi.e2e-spec.ts`

**Interfaces:**
- Produces: `createOpenApiDocument(app: INestApplication): OpenAPIObject`

- [ ] **Step 1: 실패하는 테스트** — `AppModule`로 앱을 만들고 `createOpenApiDocument(app)`로 문서를 만든다.
  - `doc.paths['/']`가 없다.
  - `doc.paths['/health'].get.security`가 `[]`이다.
  - `doc.paths['/invites/{code}'].get.security`가 `[{}, { bearer: [] }]`이다.
  - `doc.paths['/me'].get.security`, `doc.paths['/invites/{code}/join'].post.security`가 `[{ bearer: [] }]`이다.
  - `doc.components.securitySchemes.bearer`가 `{ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }`이다.
- [ ] **Step 2:** `npm run test:e2e -- test/openapi.e2e-spec.ts` → 모듈이 없어서 FAIL.
- [ ] **Step 3: `createOpenApiDocument` 구현**
  - `DocumentBuilder`: title `Yappkathon API`, description(로그인 흐름 요약: 프론트 `signInAnonymously` → `Authorization: Bearer <access_token>`, 공통 에러 본문 `{ statusCode, code, message }`, `docs/entry-tree.md`·`docs/schedule-record.md`의 GitHub 링크), `addBearerAuth(undefined, 'bearer')`.
  - 생성 뒤 `DiscoveryService`로 컨트롤러를 돌며 `${Class.name}_${method}` → 인증 모드 맵을 만든다. 모드는 메서드 → 클래스 순서로 `Reflect.getMetadata('authentication:route', ...)`를 읽어 정한다: `public: true` → 없음, `optional: true` → 선택, 그 밖 → 필수. 키 옆에 주석: `shortcut: @nestjs/authentication 내부 키, 공개 API가 생기면 교체`.
  - 각 operation의 `operationId`로 맵을 찾아 `security`를 덧쓴다.
- [ ] **Step 4:** 같은 명령 → PASS.
- [ ] **Step 5:** 커밋 메시지 제안: `feat: 코드에서 OpenAPI 문서 생성 (인증 표시 포함)`

### Task 2: 응답 스키마와 누락 방지

**Files:**
- Modify: `src/api/application/*/dto/response/*.ts` 6개 파일 (14개 `interface` → zod 스키마 + `z.infer` 타입)
- Modify: `src/api/application/*/controller/*.ts` 8개 (`@ApiTags`, 응답 데코레이터)
- Modify: `src/api/application/health/controller/health.controller.ts` (`{ ok: boolean }` 스키마)
- Test: `test/openapi.e2e-spec.ts`

**Interfaces:**
- Consumes: `createOpenApiDocument`
- Produces: `<name>ResponseSchema` (예: `profileResponseSchema`, `meResponseSchema`) 와 같은 이름의 타입 `ProfileResponse = z.infer<typeof profileResponseSchema>`. `extends`였던 타입은 `.extend()`로.

- [ ] **Step 1: 실패하는 테스트** `every operation documents its success response` — 모든 operation에 2xx 응답이 있고, 204가 아니면 `content['application/json'].schema`가 있다. 실패 메시지에 `METHOD path`를 넣는다.
- [ ] **Step 2:** `npm run test:e2e -- test/openapi.e2e-spec.ts` → FAIL (스파이크 기준 204를 뺀 22개 operation이 스키마 없음).
- [ ] **Step 3:** DTO 변환. 날짜는 `z.string()`(설명에 ISO 8601), `X | null` → `.nullable()`, 리터럴 유니온(예: `ScheduleStatus`)은 도메인 상수 배열이 있으면 `z.enum(그 배열)`.
- [ ] **Step 4:** 컨트롤러마다 `@ApiTags('<도메인>')`. 핸들러마다 실제 상태 코드에 맞춰 `@ApiOkResponse` / `@ApiCreatedResponse({ standardSchema })`, 204는 `@ApiNoContentResponse()`. 배열 응답은 `z.array(schema)`.
- [ ] **Step 5:** `npm run build && npm test && npm run test:e2e` → 전부 PASS. 생성 문서의 `components`나 응답에 `$ref` 깨짐이 없는지 확인한다.
- [ ] **Step 6:** 커밋 메시지 제안: `feat: 응답 DTO를 zod 스키마로 바꾸고 API 문서에 응답 모양 표시`

### Task 3: 문서 사이트 생성 스크립트

**Files:**
- Create: `src/openapi.ts` (빌드 산출물 `dist/openapi.js`)
- Modify: `package.json` scripts: `"openapi": "node dist/openapi.js"`
- Modify: `.gitignore` (`site/`)

**Interfaces:**
- Consumes: `createOpenApiDocument`
- Produces: `npm run openapi -- <outDir>` → `<outDir>/openapi.json`, `<outDir>/index.html`

- [ ] **Step 1:** `src/openapi.ts`: `NestFactory.create(AppModule, { logger: false })` → `createOpenApiDocument` → 파일 쓰기 → `app.close()`. listen하지 않는다. `index.html`은 jsDelivr `swagger-ui-dist@5`의 css/bundle을 불러 `url: './openapi.json'`, `supportedSubmitMethods: []`, `deepLinking: true`로 띄운다.
- [ ] **Step 2:** `npm run build && DATABASE_URL=postgresql://test:test@localhost:5432/test SUPABASE_URL=http://localhost:54321 npm run openapi -- site` → 종료 코드 0, `site/openapi.json`의 operation 수가 25(스파이크 26 − `GET /`), path 수가 18.
- [ ] **Step 3:** `npx serve site` 등으로 열어 Swagger UI가 뜨고 Try it out 버튼이 없는지 눈으로 확인한다(가능하면 스크린샷).
- [ ] **Step 4:** 커밋 메시지 제안: `feat: OpenAPI 문서 사이트 생성 스크립트`

### Task 4: Pages 배포 job

**Files:**
- Modify: `.github/workflows/ci.yml` (job `docs` 추가)
- Modify: `README.md` (문서 주소 한 줄)

- [ ] **Step 1:** job `docs`: `needs: deploy`, `if: github.event_name == 'push'`, `permissions: { pages: write, id-token: write, contents: read }`, `environment: { name: github-pages, url: ${{ steps.pages.outputs.page_url }} }`, `concurrency: { group: pages, cancel-in-progress: false }`. 단계: checkout → setup-node 24(cache npm) → `npm ci` → `npm run build` → 가짜 env로 `npm run openapi -- site` → `actions/upload-pages-artifact@v3`(path `site`) → `actions/deploy-pages@v4`(id `pages`).
- [ ] **Step 2:** `npx --yes @action-validator/cli .github/workflows/ci.yml` 또는 YAML 파싱으로 문법 확인. 기존 `test`·`deploy` job은 바뀌지 않았는지 diff로 확인.
- [ ] **Step 3:** 커밋 메시지 제안: `ci: 운영 배포 뒤 API 문서를 GitHub Pages에 배포`
- [ ] **Step 4 (사용자 허락 후):** Pages 소스를 GitHub Actions로: `gh api -X POST repos/yappkathon-12/backend/pages -f build_type=workflow`. 그리고 커밋·푸시·PR.
