import { z } from 'zod';
import { dateTime } from '../../../../support/rest/date-time.js';
import type { Profile } from '../../../../../core/domain/user/repository/profile.repository.js';

export const profileResponseSchema = z.object({
  id: z.string(),
  nickname: z.string(),
  createdAt: dateTime(),
});

export const meResponseSchema = z.object({
  id: z.string(),
  isAnonymous: z.boolean(),
  profile: profileResponseSchema
    .nullable()
    .describe('null 이면 닉네임 입력 화면으로 보낸다'),
});

export type ProfileResponse = z.infer<typeof profileResponseSchema>;
export type MeResponse = z.infer<typeof meResponseSchema>;

export function toProfileResponse(profile: Profile): ProfileResponse {
  return {
    id: profile.id,
    nickname: profile.nickname,
    createdAt: profile.createdAt.toISOString(),
  };
}
