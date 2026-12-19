import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { TreeService } from '../../../../core/application/tree/tree.service.js';
import type { AuthUser } from '../../../support/auth/auth-user.js';
import {
  type CreateTreeRequest,
  createTreeSchema,
} from '../dto/request/create-tree.request.js';
import {
  type TreeDetailResponse,
  type TreeSummaryResponse,
  toTreeDetail,
  toTreeSummary,
  treeDetailResponseSchema,
  treeSummaryResponseSchema,
} from '../dto/response/tree.response.js';

@ApiTags('tree')
@Controller('trees')
export class TreeController {
  constructor(private readonly trees: TreeService) {}

  /** 트리 만들기 */
  @ApiCreatedResponse({ standardSchema: treeDetailResponseSchema })
  @Post()
  async create(
    @CurrentUser() user: AuthUser,
    @Body({ schema: createTreeSchema }) body: CreateTreeRequest,
  ): Promise<TreeDetailResponse> {
    return toTreeDetail(await this.trees.create(user.id, body));
  }

  /** 내가 참여한 트리 목록 (랜딩) */
  @ApiOkResponse({ standardSchema: z.array(treeSummaryResponseSchema) })
  @Get()
  async listMine(
    @CurrentUser() user: AuthUser,
  ): Promise<TreeSummaryResponse[]> {
    return (await this.trees.listMine(user.id)).map(toTreeSummary);
  }

  /** 트리 홈 (멤버만) */
  @ApiOkResponse({ standardSchema: treeDetailResponseSchema })
  @Get(':treeId')
  async detail(
    @CurrentUser() user: AuthUser,
    @Param('treeId', { schema: z.uuid() }) treeId: string,
  ): Promise<TreeDetailResponse> {
    return toTreeDetail(await this.trees.getDetail(treeId, user.id));
  }
}
