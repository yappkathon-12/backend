import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { HealthController } from './api/application/health/controller/health.controller.js';
import { CommentModule } from './api/application/comment/comment.module.js';
import { MemberModule } from './api/application/member/member.module.js';
import { RecordModule } from './api/application/record/record.module.js';
import { TimetableModule } from './api/application/timetable/timetable.module.js';
import { TreeModule } from './api/application/tree/tree.module.js';
import { UserModule } from './api/application/user/user.module.js';
import { AuthModule } from './api/support/auth/auth.module.js';
import { DomainErrorFilter } from './api/support/rest/domain-error.filter.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DatabaseModule } from './infrastructure/persistence/support/database.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    AuthModule,
    UserModule,
    TreeModule,
    MemberModule,
    TimetableModule,
    RecordModule,
    CommentModule,
  ],
  controllers: [AppController, HealthController],
  providers: [
    AppService,
    { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
    { provide: APP_FILTER, useClass: DomainErrorFilter },
  ],
})
export class AppModule {}
