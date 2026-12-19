import type { INestApplication, Type } from '@nestjs/common';
import { ModulesContainer } from '@nestjs/core';
import {
  DocumentBuilder,
  type OpenAPIObject,
  SwaggerModule,
} from '@nestjs/swagger';

// shortcut: @nestjs/authentication 의 내부 메타데이터 키(@Public·@Authenticate 가 쓴다), 공개 API 가 생기면 교체
const AUTHENTICATION_METADATA = 'authentication:route';

const DOCS_URL = 'https://github.com/yappkathon-12/backend/blob/main/docs';

type SecurityRequirement = Record<string, string[]>;
const BEARER: SecurityRequirement = { bearer: [] };
const SECURITY = {
  required: [BEARER],
  none: [],
  optional: [{}, BEARER],
} satisfies Record<string, SecurityRequirement[]>;

const DESCRIPTION = `
프론트 개발자용 API 스펙입니다. \`main\` 에 머지되어 운영에 배포될 때마다 코드에서 다시 생성됩니다.

## 로그인

1. 프론트에서 \`supabase.auth.signInAnonymously()\` 로 익명 세션을 만든다.
2. 이후 요청마다 \`Authorization: Bearer <access_token>\` 을 보낸다.

자물쇠 표시가 없는 API 는 로그인 없이 호출할 수 있습니다.

## 에러

도메인 에러 본문은 \`{ statusCode, code, message }\` 입니다. 인증 실패(401)는 인증 라이브러리가 만들어 형식이 다릅니다.
에러 코드 표와 도메인 설명은 아래 문서에 있습니다.

- [진입·트리 (A 도메인)](${DOCS_URL}/entry-tree.md)
- [일정·기록 (B 도메인)](${DOCS_URL}/schedule-record.md)
`;

/** 앱의 라우트에서 OpenAPI 문서를 만든다. 인증 표시는 @Public·@Authenticate 를 읽어 붙인다. */
export function createOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Yappkathon API')
    .setDescription(DESCRIPTION)
    .addBearerAuth(undefined, 'bearer')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  const securityOf = collectSecurity(app);

  for (const operations of Object.values(document.paths)) {
    for (const operation of Object.values(operations)) {
      if (!operation || typeof operation !== 'object') continue;
      const { operationId } = operation as { operationId?: string };
      // 못 찾으면 전역 가드처럼 로그인 필수로 둔다. 틀려도 "로그인 없이 된다" 로 틀리지 않게.
      const security =
        (operationId && securityOf.get(operationId)) || SECURITY.required;
      Object.assign(operation, { security });
    }
  }
  return document;
}

/** operationId(`Controller_method`, swagger 기본값) → 인증 요구 */
function collectSecurity(app: INestApplication) {
  const result = new Map<string, SecurityRequirement[]>();
  for (const module of app.get(ModulesContainer).values()) {
    for (const wrapper of module.controllers.values()) {
      const controller = wrapper.metatype as Type | null;
      if (!controller) continue;
      // 물려받은 핸들러도 보도록 프로토타입 체인을 따라간다. 자식의 재정의가 먼저다.
      for (
        let prototype: object | null = controller.prototype as object;
        prototype && prototype !== Object.prototype;
        prototype = Object.getPrototypeOf(prototype) as object | null
      ) {
        for (const method of Object.getOwnPropertyNames(prototype)) {
          const key = `${controller.name}_${method}`;
          // getter 를 호출하지 않도록 값으로만 읽는다
          const handler: unknown = Object.getOwnPropertyDescriptor(
            prototype,
            method,
          )?.value;
          if (method === 'constructor' || typeof handler !== 'function')
            continue;
          if (!result.has(key)) {
            result.set(key, securityFor(controller, handler));
          }
        }
      }
    }
  }
  return result;
}

/** 전역 가드는 기본으로 로그인을 요구한다. 메서드 설정이 클래스 설정을 덮는다. */
function securityFor(controller: Type, handler: object): SecurityRequirement[] {
  const route = {
    ...(Reflect.getMetadata(AUTHENTICATION_METADATA, controller) as object),
    ...(Reflect.getMetadata(AUTHENTICATION_METADATA, handler) as object),
  } as { public?: boolean; optional?: boolean };
  if (route.public) return SECURITY.none;
  if (route.optional) return SECURITY.optional;
  return SECURITY.required;
}
