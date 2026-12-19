import { Body, Controller, Get, Put } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { UserService } from '../../../../core/application/user/user.service.js';
import type { AuthUser } from '../../../support/auth/auth-user.js';
import {
  type UpsertProfileRequest,
  upsertProfileSchema,
} from '../dto/request/upsert-profile.request.js';
import {
  type MeResponse,
  type ProfileResponse,
  toProfileResponse,
  meResponseSchema,
  profileResponseSchema,
} from '../dto/response/profile.response.js';

/**
 * 로그인 흐름 (로그인 화면 없음):
 * 1) 프론트: supabase.auth.signInAnonymously({ options: { data: { nickname } } })
 *    → auth.users insert 트리거가 profiles 행을 만든다
 * 2) 이후 모든 API 요청에 Authorization: Bearer <access_token>
 */
@ApiTags('user')
@Controller('me')
export class UserController {
  constructor(private readonly users: UserService) {}

  @ApiOkResponse({ standardSchema: meResponseSchema })
  @Get()
  async me(@CurrentUser() user: AuthUser): Promise<MeResponse> {
    const profile = await this.users.getProfile(user.id);
    return {
      id: user.id,
      isAnonymous: user.isAnonymous,
      profile: profile && toProfileResponse(profile),
    };
  }

  /** 닉네임 설정·수정 (본인 행만) */
  @ApiOkResponse({ standardSchema: profileResponseSchema })
  @Put()
  async upsert(
    @CurrentUser() user: AuthUser,
    @Body({ schema: upsertProfileSchema }) body: UpsertProfileRequest,
  ): Promise<ProfileResponse> {
    return toProfileResponse(
      await this.users.upsertProfile(user.id, body.nickname),
    );
  }
}
