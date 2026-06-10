import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { buildPaginationMeta } from '../common/utils/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { QueryUsersDto } from './dto/query-users.dto';
import { UpdateUserDto } from './dto/update-user.dto';

/** Public, non-sensitive columns (never exposes email). */
const PUBLIC_USER_SELECT = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
  university: true,
  course: true,
  reliabilityScore: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

/** Tag fields exposed when listing a user's interests. */
const INTEREST_TAG_SELECT = {
  id: true,
  name: true,
  normalizedName: true,
  category: true,
  usageCount: true,
} satisfies Prisma.TagSelect;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findMany(query: QueryUsersDto) {
    const { page, limit, university, search } = query;

    const where: Prisma.UserWhereInput = {};
    if (university) {
      where.university = university;
    }
    if (search) {
      where.OR = [
        { username: { contains: search, mode: 'insensitive' } },
        { displayName: { contains: search, mode: 'insensitive' } },
        { course: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: PUBLIC_USER_SELECT,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);

    return { items, pagination: buildPaginationMeta(total, page, limit) };
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        ...PUBLIC_USER_SELECT,
        bio: true,
        interests: {
          select: { tag: { select: INTEREST_TAG_SELECT } },
          orderBy: { createdAt: 'asc' },
        },
        _count: { select: { createdEvents: true, eventParticipations: true } },
      },
    });

    if (!user) {
      throw new NotFoundException(`User ${id} not found`);
    }

    const { _count, interests, ...profile } = user;
    return {
      ...profile,
      interests: interests.map((interest) => interest.tag),
      createdEventsCount: _count.createdEvents,
      joinedEventsCount: _count.eventParticipations,
    };
  }

  async update(id: string, dto: UpdateUserDto) {
    await this.ensureExists(id);

    return this.prisma.user.update({
      where: { id },
      data: dto,
      select: { ...PUBLIC_USER_SELECT, bio: true, updatedAt: true },
    });
  }

  async getInterests(id: string) {
    await this.ensureExists(id);

    const interests = await this.prisma.userInterest.findMany({
      where: { userId: id },
      select: { tag: { select: INTEREST_TAG_SELECT } },
      orderBy: { createdAt: 'asc' },
    });

    return interests.map((interest) => interest.tag);
  }

  async replaceInterests(id: string, tagIds: string[]) {
    await this.ensureExists(id);

    const uniqueIds = [...new Set(tagIds)];

    if (uniqueIds.length > 0) {
      const found = await this.prisma.tag.findMany({
        where: { id: { in: uniqueIds } },
        select: { id: true },
      });

      if (found.length !== uniqueIds.length) {
        const foundIds = new Set(found.map((tag) => tag.id));
        const missing = uniqueIds.filter((tagId) => !foundIds.has(tagId));
        throw new BadRequestException(`Unknown tag IDs: ${missing.join(', ')}`);
      }
    }

    // Replace the whole set atomically.
    await this.prisma.$transaction(async (tx) => {
      await tx.userInterest.deleteMany({ where: { userId: id } });
      if (uniqueIds.length > 0) {
        await tx.userInterest.createMany({
          data: uniqueIds.map((tagId) => ({ userId: id, tagId })),
        });
      }
    });

    return this.getInterests(id);
  }

  private async ensureExists(id: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id }, select: { id: true } });
    if (!user) {
      throw new NotFoundException(`User ${id} not found`);
    }
  }
}
