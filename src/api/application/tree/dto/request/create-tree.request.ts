import { z } from 'zod';
import { TREE_DATE_PATTERN } from '../../../../../core/domain/tree/service/tree-policy.js';

export const createTreeSchema = z.strictObject({
  name: z.string().trim().min(1).max(20),
  /** YYYY-12-24 또는 YYYY-12-25 */
  date: z
    .string()
    .regex(
      TREE_DATE_PATTERN,
      'date 는 YYYY-12-24 또는 YYYY-12-25 형식이어야 해요.',
    ),
});

export type CreateTreeRequest = z.infer<typeof createTreeSchema>;
