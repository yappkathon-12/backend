import type { Ornament } from '../service/ornament.js';

/** tree_progress 뷰의 멤버 한 행 (범례·완주 배지) */
export interface MemberProgress {
  /** 타임테이블을 확정했는지. 일정을 하나도 안 넣었으면 false */
  confirmed: boolean;
  totalCount: number;
  /** 완료(기록 있음) 수 — 범례의 "완료 수" */
  doneCount: number;
  skippedCount: number;
  plannedCount: number;
  /** 완주 배지: 확정 + 예정 일정 0개 */
  finished: boolean;
}

export interface Member {
  treeId: string;
  userId: string;
  nickname: string;
  ornament: Ornament;
  isOwner: boolean;
  joinedAt: Date;
  progress: MemberProgress;
}

/** 멤버·is_open 검사에 쓰는 트리 접근 정보. 트리가 없으면 null. */
export interface TreeAccessRow {
  /** 트리 날짜 YYYY-MM-DD (일정 시각 계산용) */
  date: string;
  isMember: boolean;
  isOwner: boolean;
  isOpen: boolean;
}

export abstract class MemberRepository {
  abstract findAccess(
    treeId: string,
    userId: string,
  ): Promise<TreeAccessRow | null>;
  abstract listByTree(treeId: string): Promise<Member[]>;
  abstract find(treeId: string, userId: string): Promise<Member | null>;
  /** 같은 트리에 같은 색+모양이 있으면 OrnamentTakenError */
  abstract updateOrnament(
    treeId: string,
    userId: string,
    ornament: Ornament,
  ): Promise<void>;
}
