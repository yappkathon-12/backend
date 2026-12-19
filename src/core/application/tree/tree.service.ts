import { Injectable } from '@nestjs/common';
import {
  MemberRepository,
  type Member,
} from '../../domain/member/repository/member.repository.js';
import { pickOrnament } from '../../domain/member/service/ornament.js';
import {
  InviteNotFoundError,
  TreeDatePassedError,
  TreeNotFoundError,
} from '../../domain/tree/error/tree.error.js';
import {
  type Tree,
  TreeRepository,
} from '../../domain/tree/repository/tree.repository.js';
import {
  generateInviteCode,
  INVITE_CODE_PATTERN,
} from '../../domain/tree/service/invite-code.js';
import {
  MAX_MEMBERS,
  treeEndsAt,
} from '../../domain/tree/service/tree-policy.js';
import { TreeAccessService } from '../member/tree-access.service.js';
import { UserService } from '../user/user.service.js';

export interface TreeDetail {
  tree: Tree;
  members: Member[];
  me: Member;
}

export interface InvitePreview {
  tree: Tree;
  /** 요청자가 이미 멤버인지 (→ 프론트가 트리 홈으로 바로 이동) */
  joined: boolean;
}

export interface JoinResult {
  tree: Tree;
  member: Member;
  /** 이번 요청으로 새로 참여했으면 true, 이미 멤버였으면 false */
  joined: boolean;
}

@Injectable()
export class TreeService {
  constructor(
    private readonly trees: TreeRepository,
    private readonly members: MemberRepository,
    private readonly access: TreeAccessService,
    private readonly users: UserService,
  ) {}

  /** 트리 생성 + 8자 초대코드 + 방장을 첫 멤버로 추가(오너먼트 자동 배정) */
  async create(
    userId: string,
    input: { name: string; date: string },
  ): Promise<TreeDetail> {
    await this.users.requireProfile(userId);
    if (treeEndsAt(input.date).getTime() <= Date.now())
      throw new TreeDatePassedError();

    const treeId = await this.trees.createWithOwner(
      { ...input, ownerId: userId },
      generateInviteCode,
      pickOrnament,
    );
    return this.getDetail(treeId, userId);
  }

  listMine(userId: string): Promise<Tree[]> {
    return this.trees.listByMember(userId);
  }

  /** 트리 홈 (멤버만) */
  async getDetail(treeId: string, userId: string): Promise<TreeDetail> {
    await this.access.assertMember(treeId, userId);
    const tree = await this.trees.findById(treeId);
    if (!tree) throw new TreeNotFoundError();
    const members = await this.members.listByTree(treeId);
    return { tree, members, me: members.find((m) => m.userId === userId)! };
  }

  /** 초대 미리보기: 비멤버·비로그인도 볼 수 있다 */
  async previewInvite(code: string, userId?: string): Promise<InvitePreview> {
    if (!INVITE_CODE_PATTERN.test(code)) throw new InviteNotFoundError();
    const tree = await this.trees.findByInviteCode(code);
    if (!tree) throw new InviteNotFoundError();
    const joined = userId ? await this.trees.isMember(tree.id, userId) : false;
    return { tree, joined };
  }

  /** 참여하기: 이미 멤버면 그대로 반환, 아니면 인원·is_open 확인 후 오너먼트 배정 */
  async join(code: string, userId: string): Promise<JoinResult> {
    if (!INVITE_CODE_PATTERN.test(code)) throw new InviteNotFoundError();
    await this.users.requireProfile(userId);

    const { treeId, joined } = await this.trees.join(
      code,
      userId,
      MAX_MEMBERS,
      pickOrnament,
    );
    const [tree, member] = await Promise.all([
      this.trees.findById(treeId),
      this.members.find(treeId, userId),
    ]);
    return { tree: tree!, member: member!, joined };
  }
}
