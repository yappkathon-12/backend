import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { records } from '../../record/entity/record.entity.js';
import { trees } from '../../tree/entity/tree.entity.js';
import { profiles } from '../../user/entity/profile.entity.js';

/** prisma/schema.prisma 의 Comment 와 같아야 한다. */
export const comments = pgTable('comments', {
  id: uuid('id').primaryKey().defaultRandom(),
  recordId: uuid('record_id')
    .notNull()
    .references(() => records.id, { onDelete: 'cascade' }),
  treeId: uuid('tree_id')
    .notNull()
    .references(() => trees.id, { onDelete: 'cascade' }),
  userId: uuid('user_id')
    .notNull()
    .references(() => profiles.id, { onDelete: 'cascade' }),
  body: text('body').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});
