import type {
  InvitePreview,
  JoinResult,
  TreeDetail,
} from '../../../../../core/application/tree/tree.service.js';
import type { Tree } from '../../../../../core/domain/tree/repository/tree.repository.js';
import { MAX_MEMBERS } from '../../../../../core/domain/tree/service/tree-policy.js';
import { z } from 'zod';
import { dateTime } from '../../../../support/rest/date-time.js';
import {
  memberResponseSchema,
  toMemberResponse,
} from '../../../member/dto/response/member.response.js';

export const treeSummaryResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  date: z.string().describe('YYYY-12-24 또는 YYYY-12-25'),
  endsAt: dateTime(),
  inviteCode: z.string(),
  ownerId: z.string(),
  isOpen: z.boolean(),
  memberCount: z.number().int(),
  maxMembers: z.number().int(),
  starOn: z
    .boolean()
    .describe('트리 꼭대기 별: 확정한 멤버가 1명 이상이고 그 전원이 완주'),
  createdAt: dateTime(),
});

export const treeDetailResponseSchema = treeSummaryResponseSchema.extend({
  members: z.array(memberResponseSchema),
  me: memberResponseSchema,
});

export const invitePreviewResponseSchema = z
  .object({
    name: z.string(),
    date: z.string(),
    memberCount: z.number().int(),
    maxMembers: z.number().int(),
    isFull: z.boolean(),
    isOpen: z.boolean(),
    ornamentCount: z
      .number()
      .int()
      .describe('트리에 걸린 오너먼트 수 (OG 이미지용)'),
    starOn: z.boolean().describe('트리 꼭대기 별 (OG 이미지용)'),
    joinedTreeId: z
      .string()
      .nullable()
      .describe(
        '이미 참여했으면 트리 id (→ 트리 홈으로 바로 이동), 아니면 null',
      ),
  })
  .describe(
    '비멤버·비로그인도 본다: 이름·날짜·인원수와 OG 이미지용 개수만 (기록 내용·멤버 정보 없음)',
  );

export const joinResponseSchema = z.object({
  tree: treeSummaryResponseSchema,
  member: memberResponseSchema,
  joined: z.boolean().describe('이미 멤버였으면 false'),
});

export type TreeSummaryResponse = z.infer<typeof treeSummaryResponseSchema>;
export type TreeDetailResponse = z.infer<typeof treeDetailResponseSchema>;
export type InvitePreviewResponse = z.infer<typeof invitePreviewResponseSchema>;
export type JoinResponse = z.infer<typeof joinResponseSchema>;

export function toTreeSummary(tree: Tree): TreeSummaryResponse {
  return {
    id: tree.id,
    name: tree.name,
    date: tree.date,
    endsAt: tree.endsAt.toISOString(),
    inviteCode: tree.inviteCode,
    ownerId: tree.ownerId,
    isOpen: tree.isOpen,
    memberCount: tree.memberCount,
    maxMembers: MAX_MEMBERS,
    starOn: tree.starOn,
    createdAt: tree.createdAt.toISOString(),
  };
}

export function toTreeDetail(detail: TreeDetail): TreeDetailResponse {
  return {
    ...toTreeSummary(detail.tree),
    members: detail.members.map(toMemberResponse),
    me: toMemberResponse(detail.me),
  };
}

export function toInvitePreview({
  tree,
  joined,
}: InvitePreview): InvitePreviewResponse {
  return {
    name: tree.name,
    date: tree.date,
    memberCount: tree.memberCount,
    maxMembers: MAX_MEMBERS,
    isFull: tree.memberCount >= MAX_MEMBERS,
    isOpen: tree.isOpen,
    ornamentCount: tree.ornamentCount,
    starOn: tree.starOn,
    joinedTreeId: joined ? tree.id : null,
  };
}

export function toJoinResponse(result: JoinResult): JoinResponse {
  return {
    tree: toTreeSummary(result.tree),
    member: toMemberResponse(result.member),
    joined: result.joined,
  };
}
