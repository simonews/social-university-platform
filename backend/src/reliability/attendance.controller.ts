import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';

import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../auth/types/authenticated-user';
import { BulkAttendanceDto } from './dto/bulk-attendance.dto';
import { SingleAttendanceDto } from './dto/single-attendance.dto';
import { ReliabilityService } from './reliability.service';

/**
 * Event-scoped attendance routes. Shares the `events` base path with
 * EventsController and ParticipationController; NestJS merges controllers on the
 * same prefix as long as their method+path pairs are distinct.
 */
@Controller('events')
export class AttendanceController {
  constructor(private readonly reliabilityService: ReliabilityService) {}

  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Post(':id/attendance')
  confirmBulk(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: BulkAttendanceDto,
  ) {
    return this.reliabilityService.confirmBulkAttendance(id, user.id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Post(':eventId/participants/:userId/attendance')
  confirmSingle(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SingleAttendanceDto,
  ) {
    return this.reliabilityService.confirmSingleAttendance(eventId, userId, user.id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id/attendance/summary')
  attendanceSummary(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reliabilityService.getEventAttendanceSummary(id, user.id);
  }
}
