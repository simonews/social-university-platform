import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { AttendanceController } from './attendance.controller';
import { ReliabilityService } from './reliability.service';

@Module({
  imports: [AuthModule],
  controllers: [AttendanceController],
  providers: [ReliabilityService],
  exports: [ReliabilityService],
})
export class ReliabilityModule {}
