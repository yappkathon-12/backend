import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import type { OpenAPIObject } from '@nestjs/swagger';
import { AppModule } from './../src/app.module.js';
import { createOpenApiDocument } from './../src/api/support/openapi/openapi-document.js';

describe('OpenAPI 문서', () => {
  let app: INestApplication;
  let doc: OpenAPIObject;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
    doc = createOpenApiDocument(app);
  });

  afterAll(async () => {
    await app.close();
  });

  it('샘플 GET / 는 문서에 없다', () => {
    expect(doc.paths['/']).toBeUndefined();
  });

  it('Bearer 보안 스킴을 정의한다', () => {
    expect(doc.components?.securitySchemes?.bearer).toEqual({
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
    });
  });

  it('@Public 라우트는 인증이 없다', () => {
    expect(doc.paths['/health'].get?.security).toEqual([]);
  });

  it('선택 로그인 라우트는 인증 없이도, Bearer 로도 호출할 수 있다', () => {
    expect(doc.paths['/invites/{code}'].get?.security).toEqual([
      {},
      { bearer: [] },
    ]);
  });

  it('모든 API 가 성공 응답 모양을 문서에 적는다', () => {
    const missing: string[] = [];
    for (const [path, operations] of Object.entries(doc.paths)) {
      for (const [method, operation] of Object.entries(operations)) {
        const responses = (operation as { responses?: Record<string, any> })
          .responses;
        if (!responses) continue;
        const success = Object.entries(responses).find(([code]) =>
          code.startsWith('2'),
        );
        const ok =
          success &&
          (success[0] === '204' ||
            success[1]?.content?.['application/json']?.schema);
        if (!ok) missing.push(`${method.toUpperCase()} ${path}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('그 밖의 라우트는 Bearer 가 필수다', () => {
    expect(doc.paths['/me'].get?.security).toEqual([{ bearer: [] }]);
    expect(doc.paths['/invites/{code}/join'].post?.security).toEqual([
      { bearer: [] },
    ]);
  });
});
