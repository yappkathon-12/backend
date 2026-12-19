import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { MemberService } from '../../../../core/application/member/member.service.js';
import type { AuthUser } from '../../../support/auth/auth-user.js';
import {
  type UpdateOrnamentRequest,
  updateOrnamentSchema,
} from '../dto/request/update-ornament.request.js';
import {
  type MemberListResponse,
  type MemberResponse,
  ORNAMENT_PALETTE,
  toMemberResponse,
  memberListResponseSchema,
  memberResponseSchema,
} from '../dto/response/member.response.js';

const treeIdSchema = z.uuid();

@ApiTags('member')
@Controller('trees/:treeId/members')
export class MemberController {
  constructor(private readonly members: MemberService) {}

  /** 멤버 목록(범례) + 오너먼트 팔레트 */
  @ApiOkResponse({ standardSchema: memberListResponseSchema })
  @Get()
  async list(
    @CurrentUser() user: AuthUser,
    @Param('treeId', { schema: treeIdSchema }) treeId: string,
  ): Promise<MemberListResponse> {
    const members = await this.members.list(treeId, user.id);
    return {
      members: members.map(toMemberResponse),
      palette: ORNAMENT_PALETTE,
    };
  }

  /** 내 오너먼트 색·모양 변경 */
  @ApiOkResponse({ standardSchema: memberResponseSchema })
  @Patch('me/ornament')
  async updateMyOrnament(
    @CurrentUser() user: AuthUser,
    @Param('treeId', { schema: treeIdSchema }) treeId: string,
    @Body({ schema: updateOrnamentSchema }) body: UpdateOrnamentRequest,
  ): Promise<MemberResponse> {
    return toMemberResponse(
      await this.members.updateMyOrnament(treeId, user.id, body),
    );
  }
}
