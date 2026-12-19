import { Module } from '@nestjs/common';
import { RecordService } from '../../../core/application/record/record.service.js';
import { RecordRepository } from '../../../core/domain/record/repository/record.repository.js';
import { StorageModule } from '../../../infrastructure/client/storage/storage.module.js';
import { DrizzleRecordRepository } from '../../../infrastructure/persistence/domain/record/repository/drizzle-record.repository.js';
import { MemberModule } from '../member/member.module.js';
import { TimetableModule } from '../timetable/timetable.module.js';
import { RecordController } from './controller/record.controller.js';

@Module({
  imports: [MemberModule, TimetableModule, StorageModule],
  controllers: [RecordController],
  providers: [
    RecordService,
    { provide: RecordRepository, useClass: DrizzleRecordRepository },
  ],
  exports: [RecordRepository],
})
export class RecordModule {}
