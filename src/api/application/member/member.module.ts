import { Module } from '@nestjs/common';
import { MemberService } from '../../../core/application/member/member.service.js';
import { TreeAccessService } from '../../../core/application/member/tree-access.service.js';
import { MemberRepository } from '../../../core/domain/member/repository/member.repository.js';
import { DrizzleMemberRepository } from '../../../infrastructure/persistence/domain/member/repository/drizzle-member.repository.js';
import { MemberController } from './controller/member.controller.js';

/**
 * B 도메인은 이 모듈을 import 해서 TreeAccessService(멤버·is_open 검사)를 쓴다.
 */
@Module({
  controllers: [MemberController],
  providers: [
    MemberService,
    TreeAccessService,
    { provide: MemberRepository, useClass: DrizzleMemberRepository },
  ],
  exports: [TreeAccessService, MemberRepository],
})
export class MemberModule {}
