import { date, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { profiles } from '../../user/entity/profile.entity.js';

/** supabase/migrations 의 public.trees 와 같아야 한다. ends_at 은 트리거가 다시 계산한다. */
export const trees = pgTable('trees', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  date: date('date', { mode: 'string' }).notNull(),
  endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
  inviteCode: text('invite_code').notNull().unique(),
  ownerId: uuid('owner_id')
    .notNull()
    .references(() => profiles.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});
