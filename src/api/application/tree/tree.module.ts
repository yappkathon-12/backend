import { Module } from '@nestjs/common';
import { TreeService } from '../../../core/application/tree/tree.service.js';
import { TreeRepository } from '../../../core/domain/tree/repository/tree.repository.js';
import { DrizzleTreeRepository } from '../../../infrastructure/persistence/domain/tree/repository/drizzle-tree.repository.js';
import { MemberModule } from '../member/member.module.js';
import { UserModule } from '../user/user.module.js';
import { InviteController } from './controller/invite.controller.js';
import { TreeController } from './controller/tree.controller.js';

@Module({
  imports: [UserModule, MemberModule],
  controllers: [TreeController, InviteController],
  providers: [
    TreeService,
    { provide: TreeRepository, useClass: DrizzleTreeRepository },
  ],
})
export class TreeModule {}
