import { Injectable } from '@nestjs/common';
import {
  type Member,
  MemberRepository,
} from '../../domain/member/repository/member.repository.js';
import type { Ornament } from '../../domain/member/service/ornament.js';
import { TreeAccessService } from './tree-access.service.js';

@Injectable()
export class MemberService {
  constructor(
    private readonly members: MemberRepository,
    private readonly access: TreeAccessService,
  ) {}

  async list(treeId: string, userId: string): Promise<Member[]> {
    await this.access.assertMember(treeId, userId);
    return this.members.listByTree(treeId);
  }

  /** 본인 오너먼트만, 읽기 전용 전까지 바꿀 수 있다 */
  async updateMyOrnament(
    treeId: string,
    userId: string,
    ornament: Ornament,
  ): Promise<Member> {
    await this.access.assertWritable(treeId, userId);
    await this.members.updateOrnament(treeId, userId, ornament);
    return (await this.members.find(treeId, userId))!;
  }
}
