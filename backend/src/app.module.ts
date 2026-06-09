import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AuthModule } from './auth/auth.module';
import { CommonModule } from './common/common.module';
import { EventsModule } from './events/events.module';
import { ParticipationModule } from './participation/participation.module';
import { PrismaModule } from './prisma/prisma.module';
import { ReliabilityModule } from './reliability/reliability.module';
import { TagsModule } from './tags/tags.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    // Loads and validates environment variables app-wide.
    ConfigModule.forRoot({ isGlobal: true }),

    // Infrastructure modules.
    PrismaModule,
    CommonModule,

    // Feature modules (skeletons only in this phase).
    AuthModule,
    UsersModule,
    EventsModule,
    TagsModule,
    ParticipationModule,
    ReliabilityModule,
  ],
})
export class AppModule {}
