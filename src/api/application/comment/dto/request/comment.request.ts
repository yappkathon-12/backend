import { z } from 'zod';

export const createCommentSchema = z.strictObject({
  body: z.string().trim().min(1).max(200),
});

export type CreateCommentRequest = z.infer<typeof createCommentSchema>;
