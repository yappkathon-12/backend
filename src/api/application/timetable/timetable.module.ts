import { Module } from '@nestjs/common';
import { TimetableService } from '../../../core/application/timetable/timetable.service.js';
import { TimetableRepository } from '../../../core/domain/timetable/repository/timetable.repository.js';
import { DrizzleTimetableRepository } from '../../../infrastructure/persistence/domain/timetable/repository/drizzle-timetable.repository.js';
import { MemberModule } from '../member/member.module.js';
import { TimetableController } from './controller/timetable.controller.js';

@Module({
  imports: [MemberModule],
  controllers: [TimetableController],
  providers: [
    TimetableService,
    { provide: TimetableRepository, useClass: DrizzleTimetableRepository },
  ],
  exports: [TimetableRepository],
})
export class TimetableModule {}
