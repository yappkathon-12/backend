import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import type { AuthUser } from './auth-user.js';

/**
 * Authorization: Bearer <Supabase access token> 검증.
 * SUPABASE_URL 의 JWKS(/auth/v1/.well-known/jwks.json)로 서명을 확인하고 iss·aud·exp 를 검사한다.
 * 닉네임 로그인은 프론트의 signInAnonymously 로 만든 익명 세션이다.
 */
@Injectable()
export class SupabaseJwtProvider extends JwtBearerProvider<AuthUser> {
  constructor(config: ConfigService, registry: AuthenticationRegistry) {
    const supabaseUrl = config
      .getOrThrow<string>('SUPABASE_URL')
      .replace(/\/+$/, '');
    super({
      jwks: `${supabaseUrl}/auth/v1/.well-known/jwks.json`,
      issuer: `${supabaseUrl}/auth/v1`,
      audience: 'authenticated',
    });
    registry.registerProvider(this);
  }

  protected validate(claims: JwtClaims): AuthUser | null {
    if (!claims.sub || claims.role !== 'authenticated') return null;
    return { id: claims.sub, isAnonymous: claims.is_anonymous === true };
  }
}
