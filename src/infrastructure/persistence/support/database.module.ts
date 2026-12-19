import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

/**
 * Supabase Postgres (Transaction pooler, 6543).
 * postgres 역할로 접속해 RLS 를 우회하므로 권한 검사는 반드시 API(core/application)에서 한다.
 * 스키마·트리거·RLS 는 supabase/migrations 의 SQL 이 기준이다.
 */
@Module({
  imports: [
    DrizzleModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const connectionString = config.getOrThrow<string>('DATABASE_URL');
        const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(connectionString);
        const pool = new Pool({
          connectionString,
          // 서버리스(Vercel)는 인스턴스가 많아지므로 인스턴스당 연결을 적게 둔다
          max: Number(config.get('DB_POOL_MAX') ?? 3),
          ssl: isLocal ? undefined : { rejectUnauthorized: false },
        });
        return { db: drizzle({ client: pool }) };
      },
    }),
  ],
})
export class DatabaseModule {}
