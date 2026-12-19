import {
  foreignKey,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import type { ScheduleStatus } from '../../../../../core/domain/timetable/service/schedule-policy.js';
import { members } from '../../member/entity/member.entity.js';
import { trees } from '../../tree/entity/tree.entity.js';

/** prisma/schema.prisma 의 Timetable 과 같아야 한다. */
export const timetables = pgTable(
  'timetables',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    treeId: uuid('tree_id').notNull(),
    userId: uuid('user_id').notNull(),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
  },
  (t) => [
    unique('timetables_tree_id_user_id_key').on(t.treeId, t.userId),
    foreignKey({
      columns: [t.treeId, t.userId],
      foreignColumns: [members.treeId, members.userId],
    }).onDelete('cascade'),
  ],
);

/** prisma/schema.prisma 의 ScheduleItem 과 같아야 한다. tree_id 는 트리거가 다시 채운다. */
export const scheduleItems = pgTable(
  'schedule_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    timetableId: uuid('timetable_id')
      .notNull()
      .references(() => timetables.id, { onDelete: 'cascade' }),
    treeId: uuid('tree_id')
      .notNull()
      .references(() => trees.id, { onDelete: 'cascade' }),
    startAt: timestamp('start_at', { withTimezone: true }).notNull(),
    title: text('title').notNull(),
    place: text('place'),
    memo: text('memo'),
    status: text('status').$type<ScheduleStatus>().notNull().default('planned'),
  },
  (t) => [
    unique('schedule_items_timetable_id_start_at_key').on(
      t.timetableId,
      t.startAt,
    ),
  ],
);
