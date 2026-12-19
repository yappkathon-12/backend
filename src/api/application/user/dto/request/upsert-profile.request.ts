import { z } from 'zod';

export const upsertProfileSchema = z.strictObject({
  nickname: z.string().trim().min(2).max(10),
});

export type UpsertProfileRequest = z.infer<typeof upsertProfileSchema>;
