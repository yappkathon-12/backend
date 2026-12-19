import { Injectable } from '@nestjs/common';
import { NotOwnerError } from '../../../common/error/not-owner.error.js';
import {
  EmptyTimetableError,
  ItemHasRecordError,
  LastScheduleItemError,
  ScheduleItemNotFoundError,
} from '../../domain/timetable/error/timetable.error.js';
import {
  type ScheduleItem,
  type Timetable,
  TimetableRepository,
} from '../../domain/timetable/repository/timetable.repository.js';
import {
  MAX_SCHEDULE_ITEMS,
  scheduleStartAt,
} from '../../domain/timetable/service/schedule-policy.js';
import { TreeAccessService } from '../member/tree-access.service.js';

export interface ScheduleItemFields {
  /** HH:MM, 10분 단위 */
  startTime: string;
  title: string;
  place?: string | null;
  memo?: string | null;
}

export type ScheduleItemChanges = Partial<ScheduleItemFields> & {
  status?: 'planned' | 'skipped';
};

@Injectable()
export class TimetableService {
  constructor(
    private readonly timetables: TimetableRepository,
    private readonly access: TreeAccessService,
  ) {}

  /** 트리 홈 타임테이블 뷰: 내 것(미확정·빈 것이어도) 먼저, 그다음 확정된 멤버 것을 참여순으로 */
  async list(treeId: string, userId: string): Promise<Timetable[]> {
    await this.access.assertMember(treeId, userId);
    const tables = await this.timetables.listVisible(treeId, userId);
    const mine = tables.find((t) => t.userId === userId) ?? {
      userId,
      confirmedAt: null,
      items: [],
    };
    return [mine, ...tables.filter((t) => t !== mine)];
  }

  async addItem(
    treeId: string,
    userId: string,
    fields: ScheduleItemFields,
  ): Promise<ScheduleItem> {
    const { date } = await this.access.assertWritable(treeId, userId);
    const itemId = await this.timetables.addItem(
      treeId,
      userId,
      {
        startAt: scheduleStartAt(date, fields.startTime),
        title: fields.title,
        place: fields.place ?? null,
        memo: fields.memo ?? null,
      },
      MAX_SCHEDULE_ITEMS,
    );
    return (await this.timetables.findItem(itemId))!;
  }

  /** 내용 수정과 건너뜀(skipped)·되돌리기(planned) */
  async updateItem(
    treeId: string,
    itemId: string,
    userId: string,
    changes: ScheduleItemChanges,
  ): Promise<ScheduleItem> {
    const { date } = await this.access.assertWritable(treeId, userId);
    const item = await this.ownItem(treeId, itemId, userId);
    if (changes.status && item.recordId) throw new ItemHasRecordError();

    const { startTime, ...rest } = changes;
    await this.timetables.updateItem(itemId, {
      ...rest,
      ...(startTime && { startAt: scheduleStartAt(date, startTime) }),
    });
    return (await this.timetables.findItem(itemId))!;
  }

  async deleteItem(
    treeId: string,
    itemId: string,
    userId: string,
  ): Promise<void> {
    await this.access.assertWritable(treeId, userId);
    const item = await this.ownItem(treeId, itemId, userId);
    if (item.recordId) throw new ItemHasRecordError();
    const mine = await this.timetables.findTimetable(treeId, userId);
    if (mine?.confirmedAt && mine.items.length <= 1)
      throw new LastScheduleItemError();
    await this.timetables.deleteItem(itemId);
  }

  /** 확정: 일정이 1개 이상이어야 한다. 이후 멤버 모두에게 공개된다 */
  async confirm(treeId: string, userId: string): Promise<Timetable> {
    await this.access.assertWritable(treeId, userId);
    if (!(await this.timetables.confirm(treeId, userId)))
      throw new EmptyTimetableError();
    return (await this.timetables.findTimetable(treeId, userId))!;
  }

  private async ownItem(
    treeId: string,
    itemId: string,
    userId: string,
  ): Promise<ScheduleItem> {
    const item = await this.timetables.findItem(itemId);
    if (!item || item.treeId !== treeId) throw new ScheduleItemNotFoundError();
    if (item.userId !== userId) throw new NotOwnerError();
    return item;
  }
}
