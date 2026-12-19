import { Injectable } from '@nestjs/common';
import { NotOwnerError } from '../../../common/error/not-owner.error.js';
import { CommentNotFoundError } from '../../domain/comment/error/comment.error.js';
import {
  type Comment,
  CommentRepository,
} from '../../domain/comment/repository/comment.repository.js';
import { RecordNotFoundError } from '../../domain/record/error/record.error.js';
import { RecordRepository } from '../../domain/record/repository/record.repository.js';
import { TreeAccessService } from '../member/tree-access.service.js';

@Injectable()
export class CommentService {
  constructor(
    private readonly comments: CommentRepository,
    private readonly records: RecordRepository,
    private readonly access: TreeAccessService,
  ) {}

  async list(recordId: string, userId: string): Promise<Comment[]> {
    const treeId = await this.recordTreeId(recordId);
    await this.access.assertMember(treeId, userId);
    return this.comments.listByRecord(recordId);
  }

  /** 같은 트리 멤버 + 읽기 전용 전 */
  async create(
    recordId: string,
    userId: string,
    body: string,
  ): Promise<Comment> {
    const treeId = await this.recordTreeId(recordId);
    await this.access.assertWritable(treeId, userId);
    const id = await this.comments.create({ recordId, treeId, userId, body });
    return (await this.comments.find(id))!;
  }

  /** 본인 댓글만. 읽기 전용이 되면 지울 수 없다 */
  async delete(commentId: string, userId: string): Promise<void> {
    const comment = await this.comments.find(commentId);
    if (!comment) throw new CommentNotFoundError();
    await this.access.assertWritable(comment.treeId, userId);
    if (comment.userId !== userId) throw new NotOwnerError();
    await this.comments.delete(commentId);
  }

  private async recordTreeId(recordId: string): Promise<string> {
    const record = await this.records.find(recordId);
    if (!record) throw new RecordNotFoundError();
    return record.treeId;
  }
}
