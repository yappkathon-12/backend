import { z } from 'zod';
import { dateTime } from '../../../../support/rest/date-time.js';
import type { Member } from '../../../../../core/domain/member/repository/member.repository.js';
import {
  ORNAMENT_COLORS,
  ORNAMENT_SHAPES,
} from '../../../../../core/domain/member/service/ornament.js';

export const memberResponseSchema = z.object({
  userId: z.string(),
  nickname: z.string(),
  ornament: z.object({
    color: z.enum(ORNAMENT_COLORS),
    shape: z.enum(ORNAMENT_SHAPES),
  }),
  isOwner: z.boolean(),
  joinedAt: dateTime(),
});

export const memberListResponseSchema = z.object({
  members: z.array(memberResponseSchema),
  palette: z
    .object({
      colors: z.array(z.enum(ORNAMENT_COLORS)).readonly(),
      shapes: z.array(z.enum(ORNAMENT_SHAPES)).readonly(),
    })
    .describe('오너먼트 고르기 화면용'),
});

export type MemberResponse = z.infer<typeof memberResponseSchema>;
export type MemberListResponse = z.infer<typeof memberListResponseSchema>;

export function toMemberResponse(member: Member): MemberResponse {
  return {
    userId: member.userId,
    nickname: member.nickname,
    ornament: member.ornament,
    isOwner: member.isOwner,
    joinedAt: member.joinedAt.toISOString(),
  };
}

export const ORNAMENT_PALETTE = {
  colors: ORNAMENT_COLORS,
  shapes: ORNAMENT_SHAPES,
};
