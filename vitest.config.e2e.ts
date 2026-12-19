import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // AppModule 은 시작할 때 이 값들을 요구한다. DB 는 첫 쿼리 때, JWKS 는 첫 토큰 검증 때
    // 연결하므로 DB·Supabase 없이 뜨는 e2e 에는 닿지 않는 주소면 된다 (CI 에는 시크릿이 없다).
    env: {
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
      SUPABASE_URL: 'http://localhost:54321',
    },
  },
});
