import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, type JwtModuleOptions, type JwtSignOptions } from '@nestjs/jwt';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService): JwtModuleOptions => ({
        secret: config.get<string>('JWT_SECRET'),
        signOptions: {
          // The env value is a string like "7d"; jsonwebtoken's types want a
          // narrower StringValue, so we assert it as a valid expiresIn.
          expiresIn: config.get<string>('JWT_EXPIRES_IN', '7d') as unknown as JwtSignOptions['expiresIn'],
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard],
  // Exported so feature modules (e.g. Users) can protect routes without
  // re-wiring JWT; AuthModule itself depends on no feature module.
  exports: [JwtAuthGuard, JwtModule],
})
export class AuthModule {}
