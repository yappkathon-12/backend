import { toPoolConfig } from './pg-connection.js';

describe('toPoolConfig', () => {
  it('sslmode 를 빼고 다른 파라미터는 남긴다', () => {
    const config = toPoolConfig(
      'postgres://u:p@aws-0-x.pooler.supabase.com:6543/postgres?sslmode=require&supa=base-pooler.x',
    );
    const url = new URL(config.connectionString!);
    expect(url.searchParams.has('sslmode')).toBe(false);
    expect(url.searchParams.get('supa')).toBe('base-pooler.x');
    expect(url.pathname).toBe('/postgres');
    expect(config.ssl).toEqual({ rejectUnauthorized: false });
  });

  it('로컬 DB 는 SSL 을 쓰지 않는다', () => {
    expect(
      toPoolConfig('postgresql://u:p@localhost:5432/x').ssl,
    ).toBeUndefined();
  });
});
