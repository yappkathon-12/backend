import type { Ornament } from '../../member/service/ornament.js';

export interface Tree {
  id: string;
  name: string;
  /** YYYY-MM-DD */
  date: string;
  endsAt: Date;
  inviteCode: string;
  ownerId: string;
  isOpen: boolean;
  memberCount: number;
  /** 트리 꼭대기 별: 확정한 멤버가 1명 이상이고 그 전원이 완주 (tree_progress) */
  starOn: boolean;
  /** 트리에 걸린 오너먼트 수 (= 기록 수). OG 이미지용 */
  ornamentCount: number;
  createdAt: Date;
}

export interface CreateTreeInput {
  name: string;
  date: string;
  ownerId: string;
}

/** 이미 찬 조합을 받아 새 오너먼트를 고르는 규칙 (core/domain/member) */
export type OrnamentPicker = (taken: readonly Ornament[]) => Ornament | null;

export abstract class TreeRepository {
  /**
   * 트리 생성 + 방장을 첫 멤버로 추가를 한 트랜잭션으로.
   * 초대코드가 겹치면 generateCode 로 다시 만든다.
   */
  abstract createWithOwner(
    input: CreateTreeInput,
    generateCode: () => string,
    pickOrnament: OrnamentPicker,
  ): Promise<string>;

  abstract findById(id: string): Promise<Tree | null>;
  abstract findByInviteCode(code: string): Promise<Tree | null>;
  abstract listByMember(userId: string): Promise<Tree[]>;
  abstract isMember(treeId: string, userId: string): Promise<boolean>;

  /**
   * 트리 행을 잠그고 참여 처리 (동시 참여 대비).
   * 이미 멤버면 joined=false. 없는 코드면 InviteNotFoundError,
   * 읽기 전용이면 TreeClosedError, 인원 초과면 TreeFullError.
   */
  abstract join(
    code: string,
    userId: string,
    maxMembers: number,
    pickOrnament: OrnamentPicker,
  ): Promise<{ treeId: string; joined: boolean }>;
}
