import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { normalizeTagName } from '../common/utils/normalize-tag';
import { buildPaginationMeta } from '../common/utils/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTagDto } from './dto/create-tag.dto';
import { QueryTagsDto, TagSort } from './dto/query-tags.dto';

const TAG_SELECT = {
  id: true,
  name: true,
  normalizedName: true,
  category: true,
  usageCount: true,
  createdAt: true,
} satisfies Prisma.TagSelect;

@Injectable()
export class TagsService {
  constructor(private readonly prisma: PrismaService) {}

  async findMany(query: QueryTagsDto) {
    const { page, limit, category, search, sort } = query;

    const where: Prisma.TagWhereInput = {};
    if (category) {
      where.category = category;
    }
    if (search) {
      const normalized = normalizeTagName(search);
      const or: Prisma.TagWhereInput[] = [{ name: { contains: search, mode: 'insensitive' } }];
      if (normalized) {
        or.push({ normalizedName: { contains: normalized } });
      }
      where.OR = or;
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.tag.findMany({
        where,
        select: TAG_SELECT,
        orderBy: this.resolveOrder(sort),
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.tag.count({ where }),
    ]);

    return { items, pagination: buildPaginationMeta(total, page, limit) };
  }

  async search(q: string) {
    const normalized = normalizeTagName(q);

    const or: Prisma.TagWhereInput[] = [{ name: { contains: q, mode: 'insensitive' } }];
    if (normalized) {
      or.push({ normalizedName: { contains: normalized } });
    }

    return this.prisma.tag.findMany({
      where: { OR: or },
      select: TAG_SELECT,
      orderBy: [{ usageCount: 'desc' }, { name: 'asc' }],
      take: 10,
    });
  }

  async create(dto: CreateTagDto) {
    const normalizedName = normalizeTagName(dto.name);
    if (!normalizedName) {
      throw new BadRequestException('Tag name must contain at least one letter or number');
    }

    // Get-or-create: never fail on duplicates, never mutate the existing tag.
    const existing = await this.prisma.tag.findUnique({
      where: { normalizedName },
      select: TAG_SELECT,
    });
    if (existing) {
      return existing;
    }

    try {
      return await this.prisma.tag.create({
        data: { name: dto.name.trim(), normalizedName, category: dto.category ?? null },
        select: TAG_SELECT,
      });
    } catch (error) {
      // Concurrent create raced us to the unique normalizedName: return theirs.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return this.prisma.tag.findUniqueOrThrow({
          where: { normalizedName },
          select: TAG_SELECT,
        });
      }
      throw error;
    }
  }

  async findOne(id: string) {
    const tag = await this.prisma.tag.findUnique({
      where: { id },
      select: {
        ...TAG_SELECT,
        _count: { select: { events: true, interestedUsers: true } },
      },
    });

    if (!tag) {
      throw new NotFoundException(`Tag ${id} not found`);
    }

    const { _count, ...rest } = tag;
    return {
      ...rest,
      eventsCount: _count.events,
      interestedUsersCount: _count.interestedUsers,
    };
  }

  private resolveOrder(
    sort?: TagSort,
  ): Prisma.TagOrderByWithRelationInput | Prisma.TagOrderByWithRelationInput[] {
    switch (sort) {
      case TagSort.RECENT:
        return { createdAt: 'desc' };
      case TagSort.ALPHABETICAL:
        return { name: 'asc' };
      case TagSort.POPULAR:
      default:
        return [{ usageCount: 'desc' }, { name: 'asc' }];
    }
  }
}
