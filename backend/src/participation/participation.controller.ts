import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';

import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';
import { AuthenticatedUser } from '../auth/types/authenticated-user';
import { ParticipantsQueryDto } from './dto/participants-query.dto';
import { ParticipationService } from './participation.service';

/**
 * Event-scoped participation routes. Shares the `events` base path with
 * EventsController (NestJS merges controllers on the same prefix as long as the
 * method+path pairs are distinct).
 */
@Controller('events')
export class ParticipationController {
  constructor(private readonly participationService: ParticipationService) {}

  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Post(':id/join')
  join(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.participationService.joinEvent(id, user.id);
  }

  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Post(':id/leave')
  leave(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.participationService.leaveEvent(id, user.id);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Get(':id/participants')
  participants(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: ParticipantsQueryDto,
    @CurrentUser() user?: AuthenticatedUser,
  ) {
    return this.participationService.listEventParticipants(id, query, user);
  }
}
