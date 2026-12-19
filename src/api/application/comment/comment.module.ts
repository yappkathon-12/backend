import { Module } from '@nestjs/common';
import { CommentService } from '../../../core/application/comment/comment.service.js';
import { CommentRepository } from '../../../core/domain/comment/repository/comment.repository.js';
import { DrizzleCommentRepository } from '../../../infrastructure/persistence/domain/comment/repository/drizzle-comment.repository.js';
import { MemberModule } from '../member/member.module.js';
import { RecordModule } from '../record/record.module.js';
import { CommentController } from './controller/comment.controller.js';

@Module({
  imports: [MemberModule, RecordModule],
  controllers: [CommentController],
  providers: [
    CommentService,
    { provide: CommentRepository, useClass: DrizzleCommentRepository },
  ],
})
export class CommentModule {}
