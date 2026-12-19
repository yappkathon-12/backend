import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { asc, eq, type SQL } from 'drizzle-orm';
import {
  type Comment,
  CommentRepository,
} from '../../../../../core/domain/comment/repository/comment.repository.js';
import type { Database } from '../../../support/database.js';
import { profiles } from '../../user/entity/profile.entity.js';
import { comments } from '../entity/comment.entity.js';

@Injectable()
export class DrizzleCommentRepository extends CommentRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {
    super();
  }

  async create(input: {
    recordId: string;
    treeId: string;
    userId: string;
    body: string;
  }): Promise<string> {
    const [row] = await this.db
      .insert(comments)
      .values(input)
      .returning({ id: comments.id });
    return row.id;
  }

  async find(id: string): Promise<Comment | null> {
    const [row] = await this.select(eq(comments.id, id));
    return row ?? null;
  }

  listByRecord(recordId: string): Promise<Comment[]> {
    return this.select(eq(comments.recordId, recordId));
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(comments).where(eq(comments.id, id));
  }

  private select(where: SQL): Promise<Comment[]> {
    return this.db
      .select({
        id: comments.id,
        recordId: comments.recordId,
        treeId: comments.treeId,
        userId: comments.userId,
        nickname: profiles.nickname,
        body: comments.body,
        createdAt: comments.createdAt,
      })
      .from(comments)
      .innerJoin(profiles, eq(profiles.id, comments.userId))
      .where(where)
      .orderBy(asc(comments.createdAt));
  }
}
