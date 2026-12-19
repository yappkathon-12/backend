import { Module } from '@nestjs/common';
import { AuthenticationModule } from '@nestjs/authentication';
import { SupabaseJwtProvider } from './supabase-jwt.provider.js';

/**
 * 모든 라우트는 기본적으로 로그인 필요(전역 가드).
 * 공개 라우트는 @Public(), 선택 로그인은 @Authenticate({ optional: true }).
 * 토큰은 Supabase 가 발급하므로 이 서버는 검증만 한다(accessToken 설정 없음).
 */
@Module({
  imports: [AuthenticationModule.forRoot({})],
  providers: [SupabaseJwtProvider],
})
export class AuthModule {}
