import type {
  Member,
  MemberProgress,
} from '../../../../../core/domain/member/repository/member.repository.js';
import {
  ORNAMENT_COLORS,
  ORNAMENT_SHAPES,
  type Ornament,
} from '../../../../../core/domain/member/service/ornament.js';

export interface MemberResponse {
  userId: string;
  nickname: string;
  ornament: Ornament;
  isOwner: boolean;
  joinedAt: string;
  /** 범례: 완료 수(doneCount), 완주 배지(finished) */
  progress: MemberProgress;
}

export interface MemberListResponse {
  members: MemberResponse[];
  /** 오너먼트 고르기 화면용 */
  palette: { colors: readonly string[]; shapes: readonly string[] };
}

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
