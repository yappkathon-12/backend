import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, sql, type SQL } from 'drizzle-orm';
import { OrnamentTakenError } from '../../../../../core/domain/member/error/member.error.js';
import {
  type Member,
  MemberRepository,
  type TreeAccessRow,
} from '../../../../../core/domain/member/repository/member.repository.js';
import type { Ornament } from '../../../../../core/domain/member/service/ornament.js';
import type { Database, Transaction } from '../../../support/database.js';
import { hasPgCode, PG_UNIQUE_VIOLATION } from '../../../support/pg-error.js';
import { treeProgress } from '../../tree/entity/tree-progress.entity.js';
import { trees } from '../../tree/entity/tree.entity.js';
import { profiles } from '../../user/entity/profile.entity.js';
import { members } from '../entity/member.entity.js';

@Injectable()
export class DrizzleMemberRepository extends MemberRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {
    super();
  }

  async findAccess(
    treeId: string,
    userId: string,
  ): Promise<TreeAccessRow | null> {
    const [row] = await this.db
      .select({
        date: trees.date,
        isMember: sql<boolean>`exists (select 1 from ${members} where ${members.treeId} = ${trees.id} and ${members.userId} = ${userId})`,
        isOwner: sql<boolean>`${trees.ownerId} = ${userId}`,
        isOpen: sql<boolean>`now() < ${trees.endsAt}`,
      })
      .from(trees)
      .where(eq(trees.id, treeId))
      .limit(1);
    return row ?? null;
  }

  listByTree(treeId: string): Promise<Member[]> {
    return selectMembers(this.db, eq(members.treeId, treeId));
  }

  async find(treeId: string, userId: string): Promise<Member | null> {
    const [row] = await selectMembers(
      this.db,
      and(eq(members.treeId, treeId), eq(members.userId, userId))!,
    );
    return row ?? null;
  }

  async updateOrnament(
    treeId: string,
    userId: string,
    ornament: Ornament,
  ): Promise<void> {
    try {
      await this.db
        .update(members)
        .set({ ornamentColor: ornament.color, ornamentShape: ornament.shape })
        .where(and(eq(members.treeId, treeId), eq(members.userId, userId)));
    } catch (error) {
      if (hasPgCode(error, PG_UNIQUE_VIOLATION)) throw new OrnamentTakenError();
      throw error;
    }
  }
}

async function selectMembers(
  db: Database | Transaction,
  where: SQL,
): Promise<Member[]> {
  const rows = await db
    .select({
      treeId: members.treeId,
      userId: members.userId,
      nickname: profiles.nickname,
      color: members.ornamentColor,
      shape: members.ornamentShape,
      isOwner: sql<boolean>`${trees.ownerId} = ${members.userId}`,
      joinedAt: members.joinedAt,
      progress: {
        confirmed: treeProgress.confirmed,
        totalCount: treeProgress.totalCount,
        doneCount: treeProgress.doneCount,
        skippedCount: treeProgress.skippedCount,
        plannedCount: treeProgress.plannedCount,
        finished: treeProgress.finished,
      },
    })
    .from(members)
    .innerJoin(profiles, eq(profiles.id, members.userId))
    .innerJoin(trees, eq(trees.id, members.treeId))
    // 뷰는 멤버마다 한 행을 만든다
    .innerJoin(
      treeProgress,
      and(
        eq(treeProgress.treeId, members.treeId),
        eq(treeProgress.userId, members.userId),
      ),
    )
    .where(where)
    .orderBy(asc(members.joinedAt));
  return rows.map(({ color, shape, ...rest }) => ({
    ...rest,
    ornament: { color, shape },
  }));
}
