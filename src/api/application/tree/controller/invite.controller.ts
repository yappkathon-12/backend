import { Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { Authenticate, CurrentUser } from '@nestjs/authentication';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { TreeService } from '../../../../core/application/tree/tree.service.js';
import type { AuthUser } from '../../../support/auth/auth-user.js';
import {
  type InvitePreviewResponse,
  type JoinResponse,
  toInvitePreview,
  toJoinResponse,
  invitePreviewResponseSchema,
  joinResponseSchema,
} from '../dto/response/tree.response.js';

@ApiTags('invite')
@Controller('invites/:code')
export class InviteController {
  constructor(private readonly trees: TreeService) {}

  /** 초대 미리보기. 비로그인도 가능하고, 로그인 상태면 이미 참여했는지 알려준다. */
  @Authenticate({ optional: true })
  @ApiOkResponse({ standardSchema: invitePreviewResponseSchema })
  @Get()
  async preview(
    @Param('code') code: string,
    @CurrentUser() user: AuthUser | null,
  ): Promise<InvitePreviewResponse> {
    return toInvitePreview(await this.trees.previewInvite(code, user?.id));
  }

  /** 참여하기 (이미 멤버면 joined: false 로 그대로 반환) */
  @ApiOkResponse({ standardSchema: joinResponseSchema })
  @Post('join')
  @HttpCode(200)
  async join(
    @Param('code') code: string,
    @CurrentUser() user: AuthUser,
  ): Promise<JoinResponse> {
    return toJoinResponse(await this.trees.join(code, user.id));
  }
}
