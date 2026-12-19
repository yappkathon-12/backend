import { z } from 'zod';
import { dateTime } from '../../../../support/rest/date-time.js';
import type { Member } from '../../../../../core/domain/member/repository/member.repository.js';
import {
  ORNAMENT_COLORS,
  ORNAMENT_SHAPES,
} from '../../../../../core/domain/member/service/ornament.js';

export const memberProgressSchema = z
  .object({
    confirmed: z
      .boolean()
      .describe('타임테이블 확정 여부. 일정을 하나도 안 넣었으면 false'),
    totalCount: z.number().int(),
    doneCount: z.number().int().describe('범례의 완료 수 (기록 있는 일정)'),
    skippedCount: z.number().int(),
    plannedCount: z.number().int(),
    finished: z.boolean().describe('완주 배지: 확정 + 예정 일정 0개'),
  })
  .describe('tree_progress 뷰의 멤버 진행 상황');

export const memberResponseSchema = z.object({
  userId: z.string(),
  nickname: z.string(),
  ornament: z.object({
    color: z.enum(ORNAMENT_COLORS),
    shape: z.enum(ORNAMENT_SHAPES),
  }),
  isOwner: z.boolean(),
  joinedAt: dateTime(),
  progress: memberProgressSchema,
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
    progress: member.progress,
  };
}

export const ORNAMENT_PALETTE = {
  colors: ORNAMENT_COLORS,
  shapes: ORNAMENT_SHAPES,
};
