import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

/** supabase/migrations 의 public.profiles 와 같아야 한다 (id → auth.users FK 는 SQL 에만 있음) */
export const profiles = pgTable('profiles', {
  id: uuid('id').primaryKey(),
  nickname: text('nickname').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});
