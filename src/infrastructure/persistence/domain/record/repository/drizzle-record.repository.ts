import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { asc, eq, sql, type SQL } from 'drizzle-orm';
import { RecordExistsError } from '../../../../../core/domain/record/error/record.error.js';
import {
  type RecordContent,
  type RecordEntry,
  RecordRepository,
} from '../../../../../core/domain/record/repository/record.repository.js';
import type { Database } from '../../../support/database.js';
import { hasPgCode, PG_UNIQUE_VIOLATION } from '../../../support/pg-error.js';
import { scheduleItems } from '../../timetable/entity/timetable.entity.js';
import { profiles } from '../../user/entity/profile.entity.js';
import { records } from '../entity/record.entity.js';

@Injectable()
export class DrizzleRecordRepository extends RecordRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {
    super();
  }

  async create(
    input: { itemId: string; treeId: string; userId: string } & RecordContent,
  ): Promise<string> {
    try {
      const [row] = await this.db
        .insert(records)
        .values(input)
        .returning({ id: records.id });
      return row.id;
    } catch (error) {
      if (hasPgCode(error, PG_UNIQUE_VIOLATION)) throw new RecordExistsError();
      throw error;
    }
  }

  async find(id: string): Promise<RecordEntry | null> {
    const [row] = await this.select(eq(records.id, id));
    return row ?? null;
  }

  listByTree(treeId: string): Promise<RecordEntry[]> {
    return this.select(eq(records.treeId, treeId));
  }

  async update(id: string, content: RecordContent): Promise<void> {
    await this.db
      .update(records)
      .set({ ...content, updatedAt: sql`now()` })
      .where(eq(records.id, id));
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(records).where(eq(records.id, id));
  }

  private select(where: SQL): Promise<RecordEntry[]> {
    return this.db
      .select({
        id: records.id,
        itemId: records.itemId,
        treeId: records.treeId,
        userId: records.userId,
        nickname: profiles.nickname,
        itemTitle: scheduleItems.title,
        itemStartAt: scheduleItems.startAt,
        body: records.body,
        photoPath: records.photoPath,
        ornamentSlot: records.ornamentSlot,
        createdAt: records.createdAt,
        updatedAt: records.updatedAt,
      })
      .from(records)
      .innerJoin(profiles, eq(profiles.id, records.userId))
      .innerJoin(scheduleItems, eq(scheduleItems.id, records.itemId))
      .where(where)
      .orderBy(asc(records.ornamentSlot));
  }
}
