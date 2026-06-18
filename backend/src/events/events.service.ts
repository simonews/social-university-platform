import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventStatus, EventVisibility, ParticipationStatus, Prisma } from '@prisma/client';

import { AuthenticatedUser } from '../auth/types/authenticated-user';
import { normalizeTagName } from '../common/utils/normalize-tag';
import { buildPaginationMeta } from '../common/utils/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEventDto } from './dto/create-event.dto';
import { EventSort, QueryEventsDto } from './dto/query-events.dto';
import { NewTagInputDto } from './dto/new-tag-input.dto';
import { UpdateEventDto } from './dto/update-event.dto';

/** Statuses that occupy a capacity spot (used for counts and availability). */
const OCCUPYING_STATUSES: ParticipationStatus[] = [
  ParticipationStatus.JOINED,
  ParticipationStatus.ATTENDED,
];

/** Public, non-sensitive user fields (never exposes email). */
const USER_SUMMARY_SELECT = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
  university: true,
  reliabilityScore: true,
} satisfies Prisma.UserSelect;

const EVENT_TAG_SELECT = {
  id: true,
  name: true,
  normalizedName: true,
  category: true,
} satisfies Prisma.TagSelect;

/** Relations loaded for a list row (no participant list). */
const EVENT_LIST_INCLUDE = {
  creator: { select: USER_SUMMARY_SELECT },
  tags: {
    select: { tag: { select: EVENT_TAG_SELECT } },
    orderBy: { tag: { name: 'asc' } },
  },
  _count: { select: { participants: { where: { status: { in: OCCUPYING_STATUSES } } } } },
} satisfies Prisma.EventInclude;

/** List include + a capped participants preview for the detail view. */
const EVENT_DETAIL_INCLUDE = {
  ...EVENT_LIST_INCLUDE,
  participants: {
    where: { status: { in: OCCUPYING_STATUSES } },
    take: 10,
    orderBy: { joinedAt: 'asc' },
    select: { user: { select: USER_SUMMARY_SELECT } },
  },
} satisfies Prisma.EventInclude;

type EventListPayload = Prisma.EventGetPayload<{ include: typeof EVENT_LIST_INCLUDE }>;
type EventDetailPayload = Prisma.EventGetPayload<{ include: typeof EVENT_DETAIL_INCLUDE }>;

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: QueryEventsDto, currentUser?: AuthenticatedUser) {
    const { page, limit } = query;
    const scopedUniversity = await this.resolveScopedUniversity(query.scope, currentUser);
    const where = this.buildWhere(query, currentUser, scopedUniversity);

    const [items, total] = await this.prisma.$transaction([
      this.prisma.event.findMany({
        where,
        include: EVENT_LIST_INCLUDE,
        orderBy: this.resolveOrder(query.sort),
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.event.count({ where }),
    ]);

    return {
      items: items.map((event) => this.formatEvent(event)),
      pagination: buildPaginationMeta(total, page, limit),
    };
  }

  async findOne(id: string, currentUser?: AuthenticatedUser) {
    const event = await this.getEventDetailOrThrow(id);

    // PRIVATE events are visible only to their creator. Use 404 (not 403) so we
    // never reveal that a PRIVATE event the caller cannot access exists.
    if (event.visibility === EventVisibility.PRIVATE && event.creatorId !== currentUser?.id) {
      throw new NotFoundException(`Event ${id} not found`);
    }

    return this.formatEventDetail(event);
  }

  /** Fetches the full event detail payload or throws 404. No visibility check. */
  private async getEventDetailOrThrow(id: string): Promise<EventDetailPayload> {
    const event = await this.prisma.event.findUnique({
      where: { id },
      include: EVENT_DETAIL_INCLUDE,
    });
    if (!event) {
      throw new NotFoundException(`Event ${id} not found`);
    }
    return event;
  }

  async create(currentUserId: string, dto: CreateEventDto) {
    this.assertCoordinatePair(dto.latitude, dto.longitude);
    const startTime = this.parseStartTime(dto.startTime);
    const endTime = this.parseEndTime(dto.endTime ?? null, startTime);

    const createdId = await this.prisma.$transaction(async (tx) => {
      const tagIds = await this.resolveEventTags(tx, dto.tagIds ?? [], dto.newTags ?? []);

      const event = await tx.event.create({
        data: {
          creatorId: currentUserId,
          title: dto.title.trim(),
          description: dto.description ?? null,
          locationName: dto.locationName.trim(),
          latitude: dto.latitude ?? null,
          longitude: dto.longitude ?? null,
          startTime,
          endTime,
          maxParticipants: dto.maxParticipants ?? null,
          ...(dto.visibility ? { visibility: dto.visibility } : {}),
          // The creator is automatically enrolled as a JOINED participant.
          participants: {
            create: { userId: currentUserId, status: ParticipationStatus.JOINED },
          },
          ...(tagIds.length
            ? { tags: { create: tagIds.map((tagId) => ({ tag: { connect: { id: tagId } } })) } }
            : {}),
        },
        select: { id: true },
      });

      if (tagIds.length) {
        await tx.tag.updateMany({
          where: { id: { in: tagIds } },
          data: { usageCount: { increment: 1 } },
        });
      }

      return event.id;
    });

    // The creator may always see their own new event (including PRIVATE ones).
    return this.formatEventDetail(await this.getEventDetailOrThrow(createdId));
  }

  async update(id: string, currentUserId: string, dto: UpdateEventDto) {
    const event = await this.prisma.event.findUnique({
      where: { id },
      select: {
        id: true,
        creatorId: true,
        status: true,
        startTime: true,
        endTime: true,
        tags: { select: { tagId: true } },
      },
    });

    if (!event) {
      throw new NotFoundException(`Event ${id} not found`);
    }
    this.ensureOwnership(event.creatorId, currentUserId);

    if (event.status === EventStatus.CANCELLED || event.status === EventStatus.COMPLETED) {
      throw new BadRequestException(
        `Cannot update an event with status ${event.status}`,
      );
    }

    this.validateUpdateDates(dto, event.startTime, event.endTime);
    await this.validateUpdateCoordinates(id, dto);
    await this.assertCapacityNotBelowParticipants(id, dto.maxParticipants);

    const data = this.buildUpdateData(dto);
    const replacingTags = dto.tagIds !== undefined || dto.newTags !== undefined;
    const currentTagIds = event.tags.map((link) => link.tagId);

    await this.prisma.$transaction(async (tx) => {
      if (replacingTags) {
        const finalTagIds = await this.resolveEventTags(tx, dto.tagIds ?? [], dto.newTags ?? []);
        const currentSet = new Set(currentTagIds);
        const finalSet = new Set(finalTagIds);
        const toAdd = finalTagIds.filter((tagId) => !currentSet.has(tagId));
        const toRemove = currentTagIds.filter((tagId) => !finalSet.has(tagId));

        if (toRemove.length) {
          await tx.eventTag.deleteMany({ where: { eventId: id, tagId: { in: toRemove } } });
          await tx.tag.updateMany({
            where: { id: { in: toRemove } },
            data: { usageCount: { decrement: 1 } },
          });
          // Keep the denormalized counter non-negative.
          await tx.tag.updateMany({
            where: { id: { in: toRemove }, usageCount: { lt: 0 } },
            data: { usageCount: 0 },
          });
        }

        if (toAdd.length) {
          await tx.eventTag.createMany({
            data: toAdd.map((tagId) => ({ eventId: id, tagId })),
          });
          await tx.tag.updateMany({
            where: { id: { in: toAdd } },
            data: { usageCount: { increment: 1 } },
          });
        }
      }

      if (Object.keys(data).length) {
        await tx.event.update({ where: { id }, data });
      }
    });

    return this.formatEventDetail(await this.getEventDetailOrThrow(id));
  }

  async cancel(id: string, currentUserId: string) {
    const event = await this.prisma.event.findUnique({
      where: { id },
      select: { id: true, creatorId: true, status: true },
    });

    if (!event) {
      throw new NotFoundException(`Event ${id} not found`);
    }
    this.ensureOwnership(event.creatorId, currentUserId);

    if (event.status === EventStatus.COMPLETED) {
      throw new BadRequestException('Cannot cancel a completed event');
    }

    await this.prisma.event.update({
      where: { id },
      data: { status: EventStatus.CANCELLED },
    });

    return this.formatEventDetail(await this.getEventDetailOrThrow(id));
  }

  // --------------------------------------------------------------------------
  // Helpers
  // --------------------------------------------------------------------------

  /**
   * For `scope=my-university`, resolves the authenticated caller's university
   * (fetched fresh, since it isn't carried in the JWT). Returns undefined for
   * any other scope or for anonymous callers, which falls back to all events.
   */
  private async resolveScopedUniversity(
    scope: string | undefined,
    currentUser?: AuthenticatedUser,
  ): Promise<string | undefined> {
    if (scope !== 'my-university' || !currentUser) {
      return undefined;
    }
    const me = await this.prisma.user.findUnique({
      where: { id: currentUser.id },
      select: { university: true },
    });
    return me?.university ?? undefined;
  }

  private buildWhere(
    query: QueryEventsDto,
    currentUser?: AuthenticatedUser,
    scopedUniversity?: string,
  ): Prisma.EventWhereInput {
    const { search, university, tag, category, status, visibility, creatorId, from, to } = query;
    const where: Prisma.EventWhereInput = {};

    // Default view: ACTIVE; an explicit status overrides it.
    where.status = status ?? EventStatus.ACTIVE;

    if (visibility) {
      where.visibility = visibility;
    }
    if (creatorId) {
      where.creatorId = creatorId;
    }
    // `scope=my-university` (resolved to the caller's university) takes precedence
    // over an explicit `university` filter; events are scoped by their creator.
    const effectiveUniversity = scopedUniversity ?? university;
    if (effectiveUniversity) {
      where.creator = { university: effectiveUniversity };
    }
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { locationName: { contains: search, mode: 'insensitive' } },
      ];
    }

    const and: Prisma.EventWhereInput[] = [];

    // Visibility access control: anonymous callers see only PUBLIC events;
    // authenticated callers also see their own PRIVATE events. Pushed into AND
    // so it never collides with the optional search OR set above.
    and.push(this.visibilityAccessWhere(currentUser));

    if (tag) {
      const normalized = normalizeTagName(tag);
      const tagOr: Prisma.TagWhereInput[] = [{ name: { equals: tag, mode: 'insensitive' } }];
      if (normalized) {
        tagOr.push({ normalizedName: normalized });
      }
      and.push({ tags: { some: { tag: { OR: tagOr } } } });
    }
    if (category) {
      and.push({ tags: { some: { tag: { category } } } });
    }
    if (and.length) {
      where.AND = and;
    }

    // Time window: explicit from/to, otherwise default to future-only when no
    // status filter was supplied (the default "upcoming ACTIVE events" view).
    if (from || to) {
      where.startTime = {
        ...(from ? { gte: new Date(from) } : {}),
        ...(to ? { lte: new Date(to) } : {}),
      };
    } else if (status === undefined) {
      where.startTime = { gte: new Date() };
    }

    return where;
  }

  /** PUBLIC events are visible to everyone; PRIVATE only to their creator. */
  private visibilityAccessWhere(currentUser?: AuthenticatedUser): Prisma.EventWhereInput {
    if (!currentUser) {
      return { visibility: EventVisibility.PUBLIC };
    }
    return {
      OR: [
        { visibility: EventVisibility.PUBLIC },
        { visibility: EventVisibility.PRIVATE, creatorId: currentUser.id },
      ],
    };
  }

  private resolveOrder(
    sort?: EventSort,
  ): Prisma.EventOrderByWithRelationInput | Prisma.EventOrderByWithRelationInput[] {
    switch (sort) {
      case EventSort.RECENT:
        return { createdAt: 'desc' };
      case EventSort.POPULAR:
        return [{ participants: { _count: 'desc' } }, { startTime: 'asc' }];
      case EventSort.UPCOMING:
      default:
        return { startTime: 'asc' };
    }
  }

  private formatEvent(event: EventListPayload) {
    return {
      id: event.id,
      title: event.title,
      description: event.description,
      locationName: event.locationName,
      latitude: event.latitude,
      longitude: event.longitude,
      startTime: event.startTime,
      endTime: event.endTime,
      maxParticipants: event.maxParticipants,
      visibility: event.visibility,
      status: event.status,
      createdAt: event.createdAt,
      creator: event.creator,
      tags: event.tags.map((link) => link.tag),
      participantsCount: event._count.participants,
      availableSpots: this.calculateAvailableSpots(event.maxParticipants, event._count.participants),
    };
  }

  private formatEventDetail(event: EventDetailPayload) {
    return {
      ...this.formatEvent(event),
      participants: event.participants.map((participant) => participant.user),
    };
  }

  private calculateAvailableSpots(maxParticipants: number | null, taken: number): number | null {
    if (maxParticipants === null) {
      return null;
    }
    return Math.max(0, maxParticipants - taken);
  }

  /**
   * Resolves the final, de-duplicated set of tag IDs to attach to an event:
   * validates existing IDs and get-or-creates new tags (by normalizedName),
   * all within the supplied transaction.
   */
  private async resolveEventTags(
    tx: Prisma.TransactionClient,
    tagIds: string[],
    newTags: NewTagInputDto[],
  ): Promise<string[]> {
    const resolved = new Set<string>();

    const uniqueExisting = [...new Set(tagIds)];
    if (uniqueExisting.length) {
      const found = await tx.tag.findMany({
        where: { id: { in: uniqueExisting } },
        select: { id: true },
      });
      if (found.length !== uniqueExisting.length) {
        const foundIds = new Set(found.map((tag) => tag.id));
        const missing = uniqueExisting.filter((tagId) => !foundIds.has(tagId));
        throw new BadRequestException(`Unknown tag IDs: ${missing.join(', ')}`);
      }
      for (const tagId of uniqueExisting) {
        resolved.add(tagId);
      }
    }

    for (const newTag of newTags) {
      const normalizedName = normalizeTagName(newTag.name);
      if (!normalizedName) {
        throw new BadRequestException(
          `Tag name "${newTag.name}" must contain at least one letter or number`,
        );
      }

      const existing = await tx.tag.findUnique({
        where: { normalizedName },
        select: { id: true },
      });
      if (existing) {
        resolved.add(existing.id);
        continue;
      }

      try {
        const created = await tx.tag.create({
          data: { name: newTag.name.trim(), normalizedName, category: newTag.category ?? null },
          select: { id: true },
        });
        resolved.add(created.id);
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          const fallback = await tx.tag.findUniqueOrThrow({
            where: { normalizedName },
            select: { id: true },
          });
          resolved.add(fallback.id);
        } else {
          throw error;
        }
      }
    }

    return [...resolved];
  }

  private ensureOwnership(eventCreatorId: string, requesterId: string): void {
    if (eventCreatorId !== requesterId) {
      throw new ForbiddenException('Only the event creator can perform this action');
    }
  }

  private assertCoordinatePair(latitude?: number, longitude?: number): void {
    if ((latitude === undefined) !== (longitude === undefined)) {
      throw new BadRequestException('latitude and longitude must be provided together');
    }
  }

  private parseStartTime(value: string): Date {
    const startTime = new Date(value);
    if (startTime.getTime() <= Date.now()) {
      throw new BadRequestException('startTime must be in the future');
    }
    return startTime;
  }

  private parseEndTime(value: string | null, startTime: Date): Date | null {
    if (value === null) {
      return null;
    }
    const endTime = new Date(value);
    if (endTime.getTime() <= startTime.getTime()) {
      throw new BadRequestException('endTime must be after startTime');
    }
    return endTime;
  }

  private validateUpdateDates(
    dto: UpdateEventDto,
    currentStart: Date,
    currentEnd: Date | null,
  ): void {
    let effectiveStart = currentStart;
    if (typeof dto.startTime === 'string') {
      effectiveStart = new Date(dto.startTime);
      if (effectiveStart.getTime() <= Date.now()) {
        throw new BadRequestException('startTime must be in the future');
      }
    }

    let effectiveEnd = currentEnd;
    if (dto.endTime !== undefined) {
      effectiveEnd = dto.endTime === null ? null : new Date(dto.endTime);
    }

    if (effectiveEnd && effectiveEnd.getTime() <= effectiveStart.getTime()) {
      throw new BadRequestException('endTime must be after startTime');
    }
  }

  private async validateUpdateCoordinates(id: string, dto: UpdateEventDto): Promise<void> {
    if (dto.latitude === undefined && dto.longitude === undefined) {
      return;
    }

    const current = await this.prisma.event.findUniqueOrThrow({
      where: { id },
      select: { latitude: true, longitude: true },
    });

    const effectiveLat = dto.latitude !== undefined ? dto.latitude : current.latitude;
    const effectiveLong = dto.longitude !== undefined ? dto.longitude : current.longitude;

    if ((effectiveLat === null) !== (effectiveLong === null)) {
      throw new BadRequestException('latitude and longitude must be provided together');
    }
  }

  private async assertCapacityNotBelowParticipants(
    id: string,
    maxParticipants?: number | null,
  ): Promise<void> {
    if (maxParticipants === undefined || maxParticipants === null) {
      return;
    }
    const taken = await this.prisma.eventParticipant.count({
      where: { eventId: id, status: { in: OCCUPYING_STATUSES } },
    });
    if (maxParticipants < taken) {
      throw new BadRequestException(
        `maxParticipants (${maxParticipants}) cannot be lower than the current participant count (${taken})`,
      );
    }
  }

  private buildUpdateData(dto: UpdateEventDto): Prisma.EventUpdateInput {
    const data: Prisma.EventUpdateInput = {};

    if (typeof dto.title === 'string') {
      data.title = dto.title.trim();
    }
    if (dto.description !== undefined) {
      data.description = dto.description;
    }
    if (typeof dto.locationName === 'string') {
      data.locationName = dto.locationName.trim();
    }
    if (dto.latitude !== undefined) {
      data.latitude = dto.latitude;
    }
    if (dto.longitude !== undefined) {
      data.longitude = dto.longitude;
    }
    if (typeof dto.startTime === 'string') {
      data.startTime = new Date(dto.startTime);
    }
    if (dto.endTime !== undefined) {
      data.endTime = dto.endTime === null ? null : new Date(dto.endTime);
    }
    if (dto.maxParticipants !== undefined) {
      data.maxParticipants = dto.maxParticipants;
    }
    if (dto.visibility !== undefined) {
      data.visibility = dto.visibility;
    }

    return data;
  }
}
