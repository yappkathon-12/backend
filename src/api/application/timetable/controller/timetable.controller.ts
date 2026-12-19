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
import { TimetableService } from '../../../../core/application/timetable/timetable.service.js';
import type { AuthUser } from '../../../support/auth/auth-user.js';
import {
  type CreateScheduleItemRequest,
  createScheduleItemSchema,
  type UpdateScheduleItemRequest,
  updateScheduleItemSchema,
} from '../dto/request/schedule-item.request.js';
import {
  type ScheduleItemResponse,
  type TimetableResponse,
  toScheduleItemResponse,
  toTimetableResponse,
  scheduleItemResponseSchema,
  timetableResponseSchema,
} from '../dto/response/timetable.response.js';

const uuid = z.uuid();

@ApiTags('timetable')
@Controller('trees/:treeId')
export class TimetableController {
  constructor(private readonly timetables: TimetableService) {}

  /** 타임테이블 뷰: 내 것(미확정·빈 것이어도) 먼저, 그다음 확정된 멤버 것 참여순 */
  @ApiOkResponse({ standardSchema: z.array(timetableResponseSchema) })
  @Get('timetables')
  async list(
    @CurrentUser() user: AuthUser,
    @Param('treeId', { schema: uuid }) treeId: string,
  ): Promise<TimetableResponse[]> {
    return (await this.timetables.list(treeId, user.id)).map(
      toTimetableResponse,
    );
  }

  /** 확정 (일정 1개 이상) */
  @ApiCreatedResponse({ standardSchema: timetableResponseSchema })
  @Post('timetable/confirm')
  async confirm(
    @CurrentUser() user: AuthUser,
    @Param('treeId', { schema: uuid }) treeId: string,
  ): Promise<TimetableResponse> {
    return toTimetableResponse(await this.timetables.confirm(treeId, user.id));
  }

  @ApiCreatedResponse({ standardSchema: scheduleItemResponseSchema })
  @Post('schedule-items')
  async addItem(
    @CurrentUser() user: AuthUser,
    @Param('treeId', { schema: uuid }) treeId: string,
    @Body({ schema: createScheduleItemSchema }) body: CreateScheduleItemRequest,
  ): Promise<ScheduleItemResponse> {
    return toScheduleItemResponse(
      await this.timetables.addItem(treeId, user.id, body),
    );
  }

  /** 내용 수정, 건너뜀 { status: 'skipped' }, 되돌리기 { status: 'planned' } */
  @ApiOkResponse({ standardSchema: scheduleItemResponseSchema })
  @Patch('schedule-items/:itemId')
  async updateItem(
    @CurrentUser() user: AuthUser,
    @Param('treeId', { schema: uuid }) treeId: string,
    @Param('itemId', { schema: uuid }) itemId: string,
    @Body({ schema: updateScheduleItemSchema }) body: UpdateScheduleItemRequest,
  ): Promise<ScheduleItemResponse> {
    return toScheduleItemResponse(
      await this.timetables.updateItem(treeId, itemId, user.id, body),
    );
  }

  @ApiNoContentResponse()
  @Delete('schedule-items/:itemId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteItem(
    @CurrentUser() user: AuthUser,
    @Param('treeId', { schema: uuid }) treeId: string,
    @Param('itemId', { schema: uuid }) itemId: string,
  ): Promise<void> {
    await this.timetables.deleteItem(treeId, itemId, user.id);
  }
}
