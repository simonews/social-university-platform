import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Put, Query } from '@nestjs/common';

import { QueryUsersDto } from './dto/query-users.dto';
import { ReplaceInterestsDto } from './dto/replace-interests.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  findMany(@Query() query: QueryUsersDto) {
    return this.usersService.findMany(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.findOne(id);
  }

  // Development-only profile update. Becomes PATCH /users/me once auth exists.
  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateUserDto) {
    return this.usersService.update(id, dto);
  }

  @Get(':id/interests')
  getInterests(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.getInterests(id);
  }

  @Put(':id/interests')
  replaceInterests(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ReplaceInterestsDto) {
    return this.usersService.replaceInterests(id, dto.tagIds);
  }
}
