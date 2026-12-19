import { Injectable } from '@nestjs/common';
import { NotMemberError } from '../../domain/member/error/member.error.js';
import { MemberRepository } from '../../domain/member/repository/member.repository.js';
import {
  TreeClosedError,
  TreeNotFoundError,
} from '../../domain/tree/error/tree.error.js';

export interface TreeAccess {
  treeId: string;
  /** 트리 날짜 YYYY-MM-DD */
  date: string;
  isOwner: boolean;
  isOpen: boolean;
}

/**
 * 멤버·is_open 검사 (A/B 공통 인터페이스).
 * B 도메인(timetable, record, comment)도 MemberModule 을 import 해서 이 서비스로 권한을 확인한다.
 */
@Injectable()
export class TreeAccessService {
  constructor(private readonly members: MemberRepository) {}

  /** 읽기: 트리가 없으면 TREE_NOT_FOUND(404), 멤버가 아니면 NOT_MEMBER(403) */
  async assertMember(treeId: string, userId: string): Promise<TreeAccess> {
    const row = await this.members.findAccess(treeId, userId);
    if (!row) throw new TreeNotFoundError();
    if (!row.isMember) throw new NotMemberError();
    return { treeId, date: row.date, isOwner: row.isOwner, isOpen: row.isOpen };
  }

  /** 쓰기: 멤버 + 아직 읽기 전용이 아님. 아니면 TREE_CLOSED(403) */
  async assertWritable(treeId: string, userId: string): Promise<TreeAccess> {
    const access = await this.assertMember(treeId, userId);
    if (!access.isOpen) throw new TreeClosedError();
    return access;
  }
}
