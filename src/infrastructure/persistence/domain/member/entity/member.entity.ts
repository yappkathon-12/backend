import {
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import type {
  OrnamentColor,
  OrnamentShape,
} from '../../../../../core/domain/member/service/ornament.js';
import { trees } from '../../tree/entity/tree.entity.js';
import { profiles } from '../../user/entity/profile.entity.js';

/** supabase/migrations 의 public.members 와 같아야 한다. */
export const members = pgTable(
  'members',
  {
    treeId: uuid('tree_id')
      .notNull()
      .references(() => trees.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    ornamentColor: text('ornament_color').$type<OrnamentColor>().notNull(),
    ornamentShape: text('ornament_shape').$type<OrnamentShape>().notNull(),
    joinedAt: timestamp('joined_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.treeId, t.userId] }),
    unique('members_tree_id_ornament_color_ornament_shape_key').on(
      t.treeId,
      t.ornamentColor,
      t.ornamentShape,
    ),
  ],
);
