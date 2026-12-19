import { integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { scheduleItems } from '../../timetable/entity/timetable.entity.js';
import { trees } from '../../tree/entity/tree.entity.js';
import { profiles } from '../../user/entity/profile.entity.js';

/** prisma/schema.prisma 의 Record 와 같아야 한다. tree_id·ornament_slot 은 트리거가 채운다. */
export const records = pgTable('records', {
  id: uuid('id').primaryKey().defaultRandom(),
  itemId: uuid('item_id')
    .notNull()
    .unique()
    .references(() => scheduleItems.id, { onDelete: 'cascade' }),
  treeId: uuid('tree_id')
    .notNull()
    .references(() => trees.id, { onDelete: 'cascade' }),
  userId: uuid('user_id')
    .notNull()
    .references(() => profiles.id, { onDelete: 'cascade' }),
  body: text('body'),
  photoPath: text('photo_path'),
  ornamentSlot: integer('ornament_slot').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});
