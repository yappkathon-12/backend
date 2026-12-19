import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { z } from 'zod';
import { CommentService } from '../../../../core/application/comment/comment.service.js';
import type { AuthUser } from '../../../support/auth/auth-user.js';
import {
  type CreateCommentRequest,
  createCommentSchema,
} from '../dto/request/comment.request.js';
import {
  type CommentResponse,
  toCommentResponse,
  commentResponseSchema,
} from '../dto/response/comment.response.js';

const uuid = z.uuid();

@ApiTags('comment')
@Controller()
export class CommentController {
  constructor(private readonly comments: CommentService) {}

  /** 오래된 순 */
  @ApiOkResponse({ standardSchema: z.array(commentResponseSchema) })
  @Get('records/:recordId/comments')
  async list(
    @CurrentUser() user: AuthUser,
    @Param('recordId', { schema: uuid }) recordId: string,
  ): Promise<CommentResponse[]> {
    return (await this.comments.list(recordId, user.id)).map(toCommentResponse);
  }

  @ApiCreatedResponse({ standardSchema: commentResponseSchema })
  @Post('records/:recordId/comments')
  async create(
    @CurrentUser() user: AuthUser,
    @Param('recordId', { schema: uuid }) recordId: string,
    @Body({ schema: createCommentSchema }) body: CreateCommentRequest,
  ): Promise<CommentResponse> {
    return toCommentResponse(
      await this.comments.create(recordId, user.id, body.body),
    );
  }

  @ApiNoContentResponse()
  @Delete('comments/:commentId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(
    @CurrentUser() user: AuthUser,
    @Param('commentId', { schema: uuid }) commentId: string,
  ): Promise<void> {
    await this.comments.delete(commentId, user.id);
  }
}
