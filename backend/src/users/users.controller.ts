import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';

import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../auth/types/authenticated-user';
import { MyParticipationsQueryDto } from '../participation/dto/my-participations-query.dto';
import { ParticipationService } from '../participation/participation.service';
import { ReliabilityHistoryQueryDto } from '../reliability/dto/reliability-history-query.dto';
import { ReliabilityService } from '../reliability/reliability.service';
import { QueryUsersDto } from './dto/query-users.dto';
import { ReplaceInterestsDto } from './dto/replace-interests.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly participationService: ParticipationService,
    private readonly reliabilityService: ReliabilityService,
  ) {}

  @Get()
  findMany(@Query() query: QueryUsersDto) {
    return this.usersService.findMany(query);
  }

  // ---- Authenticated self routes ----
  // Declared before the ':id' routes so "me" is never parsed as a UUID id.

  @UseGuards(JwtAuthGuard)
  @Patch('me')
  updateMe(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdateUserDto) {
    return this.usersService.update(user.id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me/interests')
  getMyInterests(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.getInterests(user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Put('me/interests')
  replaceMyInterests(@CurrentUser() user: AuthenticatedUser, @Body() dto: ReplaceInterestsDto) {
    return this.usersService.replaceInterests(user.id, dto.tagIds);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me/participations')
  getMyParticipations(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: MyParticipationsQueryDto,
  ) {
    return this.participationService.listMyParticipations(user.id, query);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me/reliability')
  getMyReliability(@CurrentUser() user: AuthenticatedUser) {
    return this.reliabilityService.getMyReliability(user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me/reliability/history')
  getMyReliabilityHistory(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ReliabilityHistoryQueryDto,
  ) {
    return this.reliabilityService.getMyReliabilityHistory(user.id, query);
  }

  // ---- Public routes ----

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.findOne(id);
  }

  @Get(':id/interests')
  getInterests(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.getInterests(id);
  }

  @Get(':id/reliability')
  getReliability(@Param('id', ParseUUIDPipe) id: string) {
    return this.reliabilityService.getUserReliability(id);
  }
}
