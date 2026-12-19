import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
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
import { RecordService } from '../../../../core/application/record/record.service.js';
import type { AuthUser } from '../../../support/auth/auth-user.js';
import {
  type RecordRequest,
  recordSchema,
} from '../dto/request/record.request.js';
import {
  type PhotoUploadResponse,
  type RecordDetailResponse,
  type RecordSummaryResponse,
  toRecordDetail,
  toRecordSummary,
  photoUploadResponseSchema,
  recordDetailResponseSchema,
  recordSummaryResponseSchema,
} from '../dto/response/record.response.js';

const uuid = z.uuid();

@ApiTags('record')
@Controller()
export class RecordController {
  constructor(private readonly records: RecordService) {}

  /** 사진 업로드용 signed URL (기록 등록 전에 먼저 올린다, 5MB·JPEG) */
  @ApiCreatedResponse({ standardSchema: photoUploadResponseSchema })
  @Post('trees/:treeId/record-photos')
  createPhotoUpload(
    @CurrentUser() user: AuthUser,
    @Param('treeId', { schema: uuid }) treeId: string,
  ): Promise<PhotoUploadResponse> {
    return this.records.createPhotoUpload(treeId, user.id);
  }

  /** 트리 뷰: 트리에 걸린 오너먼트(기록) 목록 */
  @ApiOkResponse({ standardSchema: z.array(recordSummaryResponseSchema) })
  @Get('trees/:treeId/records')
  async listByTree(
    @CurrentUser() user: AuthUser,
    @Param('treeId', { schema: uuid }) treeId: string,
  ): Promise<RecordSummaryResponse[]> {
    return (await this.records.listByTree(treeId, user.id)).map(
      toRecordSummary,
    );
  }

  /** 기록 남기기 → 일정 완료 + 오너먼트 */
  @ApiCreatedResponse({ standardSchema: recordDetailResponseSchema })
  @Post('schedule-items/:itemId/record')
  async create(
    @CurrentUser() user: AuthUser,
    @Param('itemId', { schema: uuid }) itemId: string,
    @Body({ schema: recordSchema }) body: RecordRequest,
  ): Promise<RecordDetailResponse> {
    return toRecordDetail(await this.records.create(itemId, user.id, body));
  }

  /** 기록 상세 (바텀시트). 댓글은 GET /records/:recordId/comments */
  @ApiOkResponse({ standardSchema: recordDetailResponseSchema })
  @Get('records/:recordId')
  async get(
    @CurrentUser() user: AuthUser,
    @Param('recordId', { schema: uuid }) recordId: string,
  ): Promise<RecordDetailResponse> {
    return toRecordDetail(await this.records.get(recordId, user.id));
  }

  @ApiOkResponse({ standardSchema: recordDetailResponseSchema })
  @Patch('records/:recordId')
  async update(
    @CurrentUser() user: AuthUser,
    @Param('recordId', { schema: uuid }) recordId: string,
    @Body({ schema: recordSchema }) body: RecordRequest,
  ): Promise<RecordDetailResponse> {
    return toRecordDetail(await this.records.update(recordId, user.id, body));
  }

  /** 오너먼트가 빠지고 일정은 예정으로 돌아간다 */
  @ApiNoContentResponse()
  @Delete('records/:recordId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(
    @CurrentUser() user: AuthUser,
    @Param('recordId', { schema: uuid }) recordId: string,
  ): Promise<void> {
    await this.records.delete(recordId, user.id);
  }
}
