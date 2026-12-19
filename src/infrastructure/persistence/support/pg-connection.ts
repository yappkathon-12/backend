import type { PoolConfig } from 'pg';

/**
 * DATABASE_URL → pg Pool 설정.
 * Supabase 가 주는 연결 문자열에는 sslmode=require 가 붙어 있는데, pg 는 이를
 * 인증서 검증(verify-full)으로 해석해 Supabase 인증서 체인에서
 * "self-signed certificate in certificate chain" 으로 실패한다.
 * 연결 문자열의 sslmode 를 빼고 ssl 옵션을 직접 준다 (로컬 DB 는 SSL 없음).
 */
export function toPoolConfig(databaseUrl: string): PoolConfig {
  const url = new URL(databaseUrl);
  url.searchParams.delete('sslmode');
  const isLocal = ['localhost', '127.0.0.1'].includes(url.hostname);
  return {
    connectionString: url.toString(),
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
  };
}
