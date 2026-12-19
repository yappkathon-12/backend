import { boolean, integer, pgView, uuid } from 'drizzle-orm/pg-core';

/**
 * 완주·별 계산 뷰. prisma/migrations/..._tree_progress 에서 만든다 (멤버마다 한 행).
 * star_on 은 같은 트리의 모든 행에서 같은 값이다.
 */
export const treeProgress = pgView('tree_progress', {
  treeId: uuid('tree_id').notNull(),
  userId: uuid('user_id').notNull(),
  confirmed: boolean('confirmed').notNull(),
  totalCount: integer('total_count').notNull(),
  doneCount: integer('done_count').notNull(),
  skippedCount: integer('skipped_count').notNull(),
  plannedCount: integer('planned_count').notNull(),
  finished: boolean('finished').notNull(),
  starOn: boolean('star_on').notNull(),
}).existing();
