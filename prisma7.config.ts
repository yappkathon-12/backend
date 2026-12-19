import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

// Prisma 7 CLI는 .env를 읽지 않는다. 로컬에서는 .env를, CI에서는 주입된 환경 변수를 쓴다.
if (existsSync('.env')) process.loadEnvFile();

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    // 마이그레이션은 Transaction pooler(6543)에서 DDL·advisory lock이 깨지므로 Session pooler 주소를 쓴다.
    url: process.env['DIRECT_URL'],
  },
});
