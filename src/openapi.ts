import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { createOpenApiDocument } from './api/support/openapi/openapi-document.js';
import { AppModule } from './app.module.js';

/**
 * API 문서 사이트를 만든다: `npm run build && npm run openapi -- <outDir>`.
 * 서버를 listen 하지 않는다. DB·Supabase 는 첫 요청 때 연결하므로 닿지 않는 주소의 env 면 된다.
 */
async function main(outDir = 'site') {
  // abortOnError: false — 초기화 실패를 조용히 exit 1 하지 않고 원인을 던진다
  const app = await NestFactory.create(AppModule, {
    logger: false,
    abortOnError: false,
  });
  await app.init();
  const document = createOpenApiDocument(app);
  await app.close();

  mkdirSync(outDir, { recursive: true });
  writeFileSync(
    join(outDir, 'openapi.json'),
    JSON.stringify(document, null, 2),
  );
  writeFileSync(join(outDir, 'index.html'), html(document.info.title));
}

const SWAGGER_UI = 'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5';

/** 읽기 전용 Swagger UI. Try it out 은 끈다. */
const html = (title: string) => `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title}</title>
    <link rel="stylesheet" href="${SWAGGER_UI}/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="${SWAGGER_UI}/swagger-ui-bundle.js"></script>
    <script>
      SwaggerUIBundle({
        url: './openapi.json',
        dom_id: '#swagger-ui',
        deepLinking: true,
        supportedSubmitMethods: [],
      });
    </script>
  </body>
</html>
`;

main(process.argv[2]).catch((error: unknown) => {
  console.error('API 문서 생성 실패:', error);
  process.exit(1);
});
