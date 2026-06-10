import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtPayload } from './types/authenticated-user';

const BCRYPT_ROUNDS = 10;

/** Self fields the owner may see — never includes passwordHash. */
const SELF_USER_SELECT = {
  id: true,
  email: true,
  username: true,
  displayName: true,
  avatarUrl: true,
  bio: true,
  university: true,
  course: true,
  reliabilityScore: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

const INTEREST_TAG_SELECT = {
  id: true,
  name: true,
  normalizedName: true,
  category: true,
  usageCount: true,
} satisfies Prisma.TagSelect;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase().trim();
    const username = dto.username.trim();

    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ email }, { username }] },
      select: { email: true, username: true },
    });
    if (existing) {
      throw new ConflictException(
        existing.email === email ? 'Email already registered' : 'Username already taken',
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    try {
      const user = await this.prisma.user.create({
        data: {
          email,
          username,
          displayName: dto.displayName.trim(),
          university: dto.university.trim(),
          course: dto.course?.trim() ?? null,
          passwordHash,
        },
        select: SELF_USER_SELECT,
      });
      return this.buildAuthResponse(user);
    } catch (error) {
      // Safety net for a concurrent registration that raced the checks above.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Email or username already in use');
      }
      throw error;
    }
  }

  async login(dto: LoginDto) {
    const identifier = dto.emailOrUsername.trim();
    const user = await this.prisma.user.findFirst({
      where: { OR: [{ email: identifier.toLowerCase() }, { username: identifier }] },
      select: { ...SELF_USER_SELECT, passwordHash: true },
    });

    // Generic error so we never reveal whether the account exists.
    const invalidCredentials = new UnauthorizedException('Invalid credentials');
    if (!user || !user.passwordHash) {
      throw invalidCredentials;
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatches) {
      throw invalidCredentials;
    }

    const { passwordHash, ...self } = user;
    return this.buildAuthResponse(self);
  }

  async getCurrentUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        ...SELF_USER_SELECT,
        interests: {
          select: { tag: { select: INTEREST_TAG_SELECT } },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Authenticated user no longer exists');
    }

    const { interests, ...self } = user;
    return { ...self, interests: interests.map((interest) => interest.tag) };
  }

  private async buildAuthResponse<T extends { id: string; username: string; email: string }>(
    user: T,
  ): Promise<{ user: T; accessToken: string }> {
    const accessToken = await this.signToken(user);
    return { user, accessToken };
  }

  private signToken(user: { id: string; username: string; email: string }): Promise<string> {
    const payload: JwtPayload = {
      sub: user.id,
      username: user.username,
      email: user.email,
    };
    return this.jwtService.signAsync(payload);
  }
}
