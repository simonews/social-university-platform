import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { ParticipationModule } from '../participation/participation.module';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [AuthModule, ParticipationModule],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
