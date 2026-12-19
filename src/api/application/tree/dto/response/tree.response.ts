import type {
  InvitePreview,
  JoinResult,
  TreeDetail,
} from '../../../../../core/application/tree/tree.service.js';
import type { Tree } from '../../../../../core/domain/tree/repository/tree.repository.js';
import { MAX_MEMBERS } from '../../../../../core/domain/tree/service/tree-policy.js';
import {
  type MemberResponse,
  toMemberResponse,
} from '../../../member/dto/response/member.response.js';

export interface TreeSummaryResponse {
  id: string;
  name: string;
  date: string;
  endsAt: string;
  inviteCode: string;
  ownerId: string;
  isOpen: boolean;
  memberCount: number;
  maxMembers: number;
  /** 트리 꼭대기 별 */
  starOn: boolean;
  createdAt: string;
}

export interface TreeDetailResponse extends TreeSummaryResponse {
  members: MemberResponse[];
  me: MemberResponse;
}

/** 비멤버에게는 이름·날짜·인원수만 */
export interface InvitePreviewResponse {
  name: string;
  date: string;
  memberCount: number;
  maxMembers: number;
  isFull: boolean;
  isOpen: boolean;
  /** 이미 참여했으면 트리 id (→ 트리 홈으로 바로 이동), 아니면 null */
  joinedTreeId: string | null;
}

export interface JoinResponse {
  tree: TreeSummaryResponse;
  member: MemberResponse;
  /** 이미 멤버였으면 false */
  joined: boolean;
}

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
