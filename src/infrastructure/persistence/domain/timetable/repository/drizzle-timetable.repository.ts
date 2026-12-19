import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, inArray, isNotNull, or, sql, type SQL } from 'drizzle-orm';
import {
  ScheduleTimeTakenError,
  TooManyScheduleItemsError,
} from '../../../../../core/domain/timetable/error/timetable.error.js';
import {
  type ScheduleItem,
  type ScheduleItemInput,
  type ScheduleItemPatch,
  type Timetable,
  TimetableRepository,
} from '../../../../../core/domain/timetable/repository/timetable.repository.js';
import type { Database } from '../../../support/database.js';
import { hasPgCode, PG_UNIQUE_VIOLATION } from '../../../support/pg-error.js';
import { members } from '../../member/entity/member.entity.js';
import { records } from '../../record/entity/record.entity.js';
import { scheduleItems, timetables } from '../entity/timetable.entity.js';

@Injectable()
export class DrizzleTimetableRepository extends TimetableRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {
    super();
  }

  listVisible(treeId: string, viewerId: string): Promise<Timetable[]> {
    return this.load(
      and(
        eq(timetables.treeId, treeId),
        or(eq(timetables.userId, viewerId), isNotNull(timetables.confirmedAt)),
      )!,
    );
  }

  async findTimetable(
    treeId: string,
    userId: string,
  ): Promise<Timetable | null> {
    const [timetable] = await this.load(
      and(eq(timetables.treeId, treeId), eq(timetables.userId, userId))!,
    );
    return timetable ?? null;
  }

  async findItem(itemId: string): Promise<ScheduleItem | null> {
    const [item] = await this.selectItems(eq(scheduleItems.id, itemId));
    return item ?? null;
  }

  addItem(
    treeId: string,
    userId: string,
    input: ScheduleItemInput,
    maxItems: number,
  ): Promise<string> {
    return this.db.transaction(async (tx) => {
      await tx.insert(timetables).values({ treeId, userId }).onConflictDoNothing();
      // 타임테이블 행을 잠가 동시에 넣어도 개수 상한을 넘지 않게 한다
      const [timetable] = await tx
        .select({ id: timetables.id })
        .from(timetables)
        .where(and(eq(timetables.treeId, treeId), eq(timetables.userId, userId)))
        .for('update');
      const [{ count }] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(scheduleItems)
        .where(eq(scheduleItems.timetableId, timetable.id));
      if (count >= maxItems) throw new TooManyScheduleItemsError();

      try {
        const [row] = await tx
          .insert(scheduleItems)
          .values({ timetableId: timetable.id, treeId, ...input })
          .returning({ id: scheduleItems.id });
        return row.id;
      } catch (error) {
        throw toTimeTaken(error);
      }
    });
  }

  async updateItem(itemId: string, patch: ScheduleItemPatch): Promise<void> {
    if (!Object.keys(patch).length) return;
    try {
      await this.db
        .update(scheduleItems)
        .set(patch)
        .where(eq(scheduleItems.id, itemId));
    } catch (error) {
      throw toTimeTaken(error);
    }
  }

  async deleteItem(itemId: string): Promise<void> {
    await this.db.delete(scheduleItems).where(eq(scheduleItems.id, itemId));
  }

  async confirm(treeId: string, userId: string): Promise<boolean> {
    const rows = await this.db
      .update(timetables)
      .set({ confirmedAt: sql`coalesce(${timetables.confirmedAt}, now())` })
      .where(
        and(
          eq(timetables.treeId, treeId),
          eq(timetables.userId, userId),
          sql`exists (select 1 from ${scheduleItems} where ${scheduleItems.timetableId} = ${timetables.id})`,
        ),
      )
      .returning({ id: timetables.id });
    return rows.length > 0;
  }

  private async load(where: SQL): Promise<Timetable[]> {
    const tables = await this.db
      .select({
        id: timetables.id,
        userId: timetables.userId,
        confirmedAt: timetables.confirmedAt,
      })
      .from(timetables)
      .innerJoin(
        members,
        and(
          eq(members.treeId, timetables.treeId),
          eq(members.userId, timetables.userId),
        ),
      )
      .where(where)
      .orderBy(asc(members.joinedAt));
    if (!tables.length) return [];

    const items = await this.selectItems(
      inArray(
        scheduleItems.timetableId,
        tables.map((t) => t.id),
      ),
    );
    return tables.map(({ id, ...timetable }) => ({
      ...timetable,
      items: items.filter((item) => item.timetableId === id),
    }));
  }

  private selectItems(where: SQL): Promise<ScheduleItem[]> {
    return this.db
      .select({
        id: scheduleItems.id,
        timetableId: scheduleItems.timetableId,
        treeId: scheduleItems.treeId,
        userId: timetables.userId,
        startAt: scheduleItems.startAt,
        title: scheduleItems.title,
        place: scheduleItems.place,
        memo: scheduleItems.memo,
        status: scheduleItems.status,
        recordId: records.id,
      })
      .from(scheduleItems)
      .innerJoin(timetables, eq(timetables.id, scheduleItems.timetableId))
      .leftJoin(records, eq(records.itemId, scheduleItems.id))
      .where(where)
      .orderBy(asc(scheduleItems.startAt));
  }
}

function toTimeTaken(error: unknown): unknown {
  return hasPgCode(error, PG_UNIQUE_VIOLATION)
    ? new ScheduleTimeTakenError()
    : error;
}
