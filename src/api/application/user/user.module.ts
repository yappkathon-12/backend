import { Module } from '@nestjs/common';
import { UserService } from '../../../core/application/user/user.service.js';
import { ProfileRepository } from '../../../core/domain/user/repository/profile.repository.js';
import { DrizzleProfileRepository } from '../../../infrastructure/persistence/domain/user/repository/drizzle-profile.repository.js';
import { UserController } from './controller/user.controller.js';

@Module({
  controllers: [UserController],
  providers: [
    UserService,
    { provide: ProfileRepository, useClass: DrizzleProfileRepository },
  ],
  exports: [UserService],
})
export class UserModule {}
