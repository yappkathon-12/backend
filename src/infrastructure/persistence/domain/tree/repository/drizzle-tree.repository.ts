import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, desc, eq, sql, type SQL } from 'drizzle-orm';
import {
  TreeClosedError,
  TreeFullError,
  InviteNotFoundError,
} from '../../../../../core/domain/tree/error/tree.error.js';
import {
  type CreateTreeInput,
  type OrnamentPicker,
  type Tree,
  TreeRepository,
} from '../../../../../core/domain/tree/repository/tree.repository.js';
import { treeEndsAt } from '../../../../../core/domain/tree/service/tree-policy.js';
import type { Database, Transaction } from '../../../support/database.js';
import { members } from '../../member/entity/member.entity.js';
import { records } from '../../record/entity/record.entity.js';
import { treeProgress } from '../entity/tree-progress.entity.js';
import { trees } from '../entity/tree.entity.js';

const INVITE_CODE_RETRIES = 5;

const treeColumns = {
  id: trees.id,
  name: trees.name,
  date: trees.date,
  endsAt: trees.endsAt,
  inviteCode: trees.inviteCode,
  ownerId: trees.ownerId,
  createdAt: trees.createdAt,
  isOpen: sql<boolean>`now() < ${trees.endsAt}`,
  memberCount: sql<number>`(select count(*)::int from ${members} where ${members.treeId} = ${trees.id})`,
  starOn: sql<boolean>`coalesce((select bool_or(${treeProgress.starOn}) from ${treeProgress} where ${treeProgress.treeId} = ${trees.id}), false)`,
  ornamentCount: sql<number>`(select count(*)::int from ${records} where ${records.treeId} = ${trees.id})`,
};

@Injectable()
export class DrizzleTreeRepository extends TreeRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {
    super();
  }

  createWithOwner(
    input: CreateTreeInput,
    generateCode: () => string,
    pickOrnament: OrnamentPicker,
  ): Promise<string> {
    return this.db.transaction(async (tx) => {
      const treeId = await insertTreeWithUniqueCode(tx, input, generateCode);
      await addMember(tx, treeId, input.ownerId, pickOrnament);
      return treeId;
    });
  }

  findById(id: string): Promise<Tree | null> {
    return this.findOne(eq(trees.id, id));
  }

  findByInviteCode(code: string): Promise<Tree | null> {
    return this.findOne(eq(trees.inviteCode, code));
  }

  listByMember(userId: string): Promise<Tree[]> {
    return this.db
      .select(treeColumns)
      .from(trees)
      .innerJoin(
        members,
        and(eq(members.treeId, trees.id), eq(members.userId, userId)),
      )
      .orderBy(desc(trees.date), desc(members.joinedAt));
  }

  async isMember(treeId: string, userId: string): Promise<boolean> {
    const rows = await this.db
      .select({ userId: members.userId })
      .from(members)
      .where(and(eq(members.treeId, treeId), eq(members.userId, userId)))
      .limit(1);
    return rows.length > 0;
  }

  join(
    code: string,
    userId: string,
    maxMembers: number,
    pickOrnament: OrnamentPicker,
  ): Promise<{ treeId: string; joined: boolean }> {
    return this.db.transaction(async (tx) => {
      // 트리 행을 잠가 동시 참여 시 인원 초과·오너먼트 충돌을 막는다
      const [tree] = await tx
        .select({ id: trees.id, isOpen: sql<boolean>`now() < ${trees.endsAt}` })
        .from(trees)
        .where(eq(trees.inviteCode, code))
        .for('update');
      if (!tree) throw new InviteNotFoundError();

      const existing = await tx
        .select({ userId: members.userId })
        .from(members)
        .where(and(eq(members.treeId, tree.id), eq(members.userId, userId)));
      if (existing.length) return { treeId: tree.id, joined: false };

      if (!tree.isOpen) throw new TreeClosedError();
      const [{ count }] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(members)
        .where(eq(members.treeId, tree.id));
      if (count >= maxMembers) throw new TreeFullError();

      await addMember(tx, tree.id, userId, pickOrnament);
      return { treeId: tree.id, joined: true };
    });
  }

  private async findOne(where: SQL): Promise<Tree | null> {
    const [row] = await this.db
      .select(treeColumns)
      .from(trees)
      .where(where)
      .limit(1);
    return row ?? null;
  }
}

async function insertTreeWithUniqueCode(
  tx: Transaction,
  input: CreateTreeInput,
  generateCode: () => string,
): Promise<string> {
  for (let i = 0; i < INVITE_CODE_RETRIES; i++) {
    const [row] = await tx
      .insert(trees)
      .values({
        name: input.name,
        date: input.date,
        endsAt: treeEndsAt(input.date),
        inviteCode: generateCode(),
        ownerId: input.ownerId,
      })
      .onConflictDoNothing({ target: trees.inviteCode })
      .returning({ id: trees.id });
    if (row) return row.id;
  }
  throw new Error('초대코드 생성 실패');
}

/** 비어 있는 색+모양을 골라 멤버로 추가. 트리 행이 잠긴 트랜잭션 안에서 호출한다. */
async function addMember(
  tx: Transaction,
  treeId: string,
  userId: string,
  pickOrnament: OrnamentPicker,
) {
  const taken = await tx
    .select({ color: members.ornamentColor, shape: members.ornamentShape })
    .from(members)
    .where(eq(members.treeId, treeId));
  const ornament = pickOrnament(taken);
  if (!ornament) throw new TreeFullError();
  await tx.insert(members).values({
    treeId,
    userId,
    ornamentColor: ornament.color,
    ornamentShape: ornament.shape,
  });
}
