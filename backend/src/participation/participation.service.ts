import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventStatus, EventVisibility, ParticipationStatus, Prisma } from '@prisma/client';

import { AuthenticatedUser } from '../auth/types/authenticated-user';
import { buildPaginationMeta } from '../common/utils/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { MyParticipationsQueryDto } from './dto/my-participations-query.dto';
import { ParticipantsQueryDto } from './dto/participants-query.dto';

/** Statuses that occupy a capacity spot (consistent with the Events module). */
const OCCUPYING_STATUSES: ParticipationStatus[] = [
  ParticipationStatus.JOINED,
  ParticipationStatus.ATTENDED,
];

/** Default participant-list filter when no status is supplied. */
const DEFAULT_PARTICIPANT_STATUSES: ParticipationStatus[] = [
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

/** Event fields returned as a summary alongside a participation. */
const EVENT_SUMMARY_SELECT = {
  id: true,
  title: true,
  locationName: true,
  startTime: true,
  endTime: true,
  visibility: true,
  status: true,
  creator: { select: USER_SUMMARY_SELECT },
  tags: {
    select: { tag: { select: EVENT_TAG_SELECT } },
    orderBy: { tag: { name: 'asc' } },
  },
} satisfies Prisma.EventSelect;

/** Participation row returned to the actor (their own, so no sensitive data). */
const PARTICIPATION_SELECT = {
  id: true,
  eventId: true,
  userId: true,
  status: true,
  joinedAt: true,
  updatedAt: true,
} satisfies Prisma.EventParticipantSelect;

type UserSummary = Prisma.UserGetPayload<{ select: typeof USER_SUMMARY_SELECT }>;
type EventSummaryPayload = Prisma.EventGetPayload<{ select: typeof EVENT_SUMMARY_SELECT }>;
type ParticipationRow = Prisma.EventParticipantGetPayload<{ select: typeof PARTICIPATION_SELECT }>;

@Injectable()
export class ParticipationService {
  constructor(private readonly prisma: PrismaService) {}

  // --------------------------------------------------------------------------
  // Join
  // --------------------------------------------------------------------------

  async joinEvent(eventId: string, currentUserId: string) {
    try {
      const result = await this.prisma.$transaction(
        async (tx) => {
          const event = await this.getEventForParticipation(tx, eventId);
          const existing = await tx.eventParticipant.findUnique({
            where: { eventId_userId: { eventId, userId: currentUserId } },
            select: { id: true, status: true },
          });

          const decideStatus = async (): Promise<ParticipationStatus> => {
            const occupancy = await this.calculateOccupancy(tx, eventId);
            const hasSpot =
              event.maxParticipants === null || occupancy < event.maxParticipants;
            return hasSpot ? ParticipationStatus.JOINED : ParticipationStatus.WAITLISTED;
          };

          let participation: ParticipationRow;

          if (!existing) {
            const status = await decideStatus();
            participation = await tx.eventParticipant.create({
              data: { eventId, userId: currentUserId, status },
              select: PARTICIPATION_SELECT,
            });
          } else {
            switch (existing.status) {
              case ParticipationStatus.JOINED:
                throw new ConflictException('You have already joined this event');
              case ParticipationStatus.WAITLISTED:
                throw new ConflictException('You are already on the waitlist for this event');
              case ParticipationStatus.ATTENDED:
              case ParticipationStatus.NO_SHOW:
                throw new ConflictException(
                  'This event is already in your history and cannot be rejoined',
                );
              case ParticipationStatus.CANCELLED: {
                const status = await decideStatus();
                // Rejoin: reset joinedAt so waitlist ordering reflects the new request.
                participation = await tx.eventParticipant.update({
                  where: { id: existing.id },
                  data: { status, joinedAt: new Date() },
                  select: PARTICIPATION_SELECT,
                });
                break;
              }
              default:
                throw new ConflictException('Invalid participation state');
            }
          }

          const occupancy = await this.calculateOccupancy(tx, eventId);
          const waitlistPosition =
            participation.status === ParticipationStatus.WAITLISTED
              ? await this.calculateWaitlistPosition(tx, eventId, participation.joinedAt)
              : null;

          return {
            participation,
            occupancy,
            maxParticipants: event.maxParticipants,
            waitlistPosition,
          };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );

      const event = await this.loadEventSummary(eventId);
      return {
        status: result.participation.status,
        participation: result.participation,
        event,
        participantsCount: result.occupancy,
        availableSpots: this.calculateAvailableSpots(result.maxParticipants, result.occupancy),
        waitlistPosition: result.waitlistPosition,
      };
    } catch (error) {
      throw this.toHttpError(error);
    }
  }

  // --------------------------------------------------------------------------
  // Leave
  // --------------------------------------------------------------------------

  async leaveEvent(eventId: string, currentUserId: string) {
    try {
      const result = await this.prisma.$transaction(
        async (tx) => {
          const event = await this.getEventForParticipation(tx, eventId);
          const existing = await tx.eventParticipant.findUnique({
            where: { eventId_userId: { eventId, userId: currentUserId } },
            select: { id: true, status: true },
          });

          if (!existing) {
            throw new NotFoundException('You are not participating in this event');
          }

          let participation: ParticipationRow;
          let promotedUser: UserSummary | null = null;

          switch (existing.status) {
            case ParticipationStatus.JOINED:
              participation = await tx.eventParticipant.update({
                where: { id: existing.id },
                data: { status: ParticipationStatus.CANCELLED },
                select: PARTICIPATION_SELECT,
              });
              // A spot just freed up: promote the earliest waitlisted user.
              promotedUser = await this.promoteNextWaitlistedUser(tx, eventId);
              break;
            case ParticipationStatus.WAITLISTED:
              participation = await tx.eventParticipant.update({
                where: { id: existing.id },
                data: { status: ParticipationStatus.CANCELLED },
                select: PARTICIPATION_SELECT,
              });
              break;
            case ParticipationStatus.CANCELLED:
              throw new ConflictException('You have already left this event');
            case ParticipationStatus.ATTENDED:
            case ParticipationStatus.NO_SHOW:
              throw new ConflictException(
                'This event is already in your history and cannot be left',
              );
            default:
              throw new ConflictException('Invalid participation state');
          }

          const occupancy = await this.calculateOccupancy(tx, eventId);
          return {
            participation,
            promotedUser,
            occupancy,
            maxParticipants: event.maxParticipants,
          };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );

      const event = await this.loadEventSummary(eventId);
      return {
        status: result.participation.status,
        participation: result.participation,
        promotedUser: result.promotedUser,
        event,
        participantsCount: result.occupancy,
        availableSpots: this.calculateAvailableSpots(result.maxParticipants, result.occupancy),
      };
    } catch (error) {
      throw this.toHttpError(error);
    }
  }

  // --------------------------------------------------------------------------
  // Participants listing (public, respects PRIVATE visibility)
  // --------------------------------------------------------------------------

  async listEventParticipants(
    eventId: string,
    query: ParticipantsQueryDto,
    currentUser?: AuthenticatedUser,
  ) {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
      select: { id: true, visibility: true, creatorId: true },
    });
    if (!event) {
      throw new NotFoundException(`Event ${eventId} not found`);
    }
    // PRIVATE events: participants are visible only to the creator. 404 (not 403).
    if (event.visibility === EventVisibility.PRIVATE && event.creatorId !== currentUser?.id) {
      throw new NotFoundException(`Event ${eventId} not found`);
    }

    const { page, limit, status } = query;
    const where: Prisma.EventParticipantWhereInput = {
      eventId,
      status: status ? status : { in: DEFAULT_PARTICIPANT_STATUSES },
    };

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.eventParticipant.findMany({
        where,
        orderBy: { joinedAt: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
        select: { status: true, joinedAt: true, user: { select: USER_SUMMARY_SELECT } },
      }),
      this.prisma.eventParticipant.count({ where }),
    ]);

    return {
      items: rows.map((row) => ({ user: row.user, status: row.status, joinedAt: row.joinedAt })),
      pagination: buildPaginationMeta(total, page, limit),
    };
  }

  // --------------------------------------------------------------------------
  // Authenticated user's own participations
  // --------------------------------------------------------------------------

  async listMyParticipations(currentUserId: string, query: MyParticipationsQueryDto) {
    const { page, limit, status, upcoming } = query;
    const where: Prisma.EventParticipantWhereInput = { userId: currentUserId };
    if (status) {
      where.status = status;
    }
    if (upcoming !== undefined) {
      where.event = { startTime: upcoming ? { gte: new Date() } : { lt: new Date() } };
    }

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.eventParticipant.findMany({
        where,
        orderBy: { event: { startTime: 'asc' } },
        skip: (page - 1) * limit,
        take: limit,
        select: { id: true, status: true, joinedAt: true, event: { select: EVENT_SUMMARY_SELECT } },
      }),
      this.prisma.eventParticipant.count({ where }),
    ]);

    return {
      items: rows.map((row) => ({
        id: row.id,
        status: row.status,
        joinedAt: row.joinedAt,
        event: this.formatEventSummary(row.event),
      })),
      pagination: buildPaginationMeta(total, page, limit),
    };
  }

  // --------------------------------------------------------------------------
  // Helpers
  // --------------------------------------------------------------------------

  /** Loads an event for a join/leave action and asserts it is active and not past. */
  private async getEventForParticipation(tx: Prisma.TransactionClient, eventId: string) {
    const event = await tx.event.findUnique({
      where: { id: eventId },
      select: { id: true, status: true, startTime: true, maxParticipants: true },
    });
    if (!event) {
      throw new NotFoundException(`Event ${eventId} not found`);
    }
    this.ensureEventIsOpen(event);
    return event;
  }

  private ensureEventIsOpen(event: { status: EventStatus; startTime: Date }): void {
    if (event.status !== EventStatus.ACTIVE) {
      throw new BadRequestException(
        `Event is not open for participation (status ${event.status})`,
      );
    }
    if (event.startTime.getTime() <= Date.now()) {
      throw new BadRequestException('Event has already started');
    }
  }

  /** Number of participants occupying a spot (JOINED or ATTENDED). */
  private calculateOccupancy(tx: Prisma.TransactionClient, eventId: string): Promise<number> {
    return tx.eventParticipant.count({
      where: { eventId, status: { in: OCCUPYING_STATUSES } },
    });
  }

  private calculateAvailableSpots(
    maxParticipants: number | null,
    occupancy: number,
  ): number | null {
    if (maxParticipants === null) {
      return null;
    }
    return Math.max(0, maxParticipants - occupancy);
  }

  /** 1-based position among WAITLISTED participants, ordered by joinedAt ascending. */
  private async calculateWaitlistPosition(
    tx: Prisma.TransactionClient,
    eventId: string,
    joinedAt: Date,
  ): Promise<number> {
    const ahead = await tx.eventParticipant.count({
      where: {
        eventId,
        status: ParticipationStatus.WAITLISTED,
        joinedAt: { lt: joinedAt },
      },
    });
    return ahead + 1;
  }

  /** Promotes the earliest WAITLISTED participant to JOINED; returns their summary. */
  private async promoteNextWaitlistedUser(
    tx: Prisma.TransactionClient,
    eventId: string,
  ): Promise<UserSummary | null> {
    const next = await tx.eventParticipant.findFirst({
      where: { eventId, status: ParticipationStatus.WAITLISTED },
      orderBy: { joinedAt: 'asc' },
      select: { id: true, user: { select: USER_SUMMARY_SELECT } },
    });
    if (!next) {
      return null;
    }
    await tx.eventParticipant.update({
      where: { id: next.id },
      data: { status: ParticipationStatus.JOINED },
    });
    return next.user;
  }

  private async loadEventSummary(eventId: string) {
    const event = await this.prisma.event.findUniqueOrThrow({
      where: { id: eventId },
      select: EVENT_SUMMARY_SELECT,
    });
    return this.formatEventSummary(event);
  }

  private formatEventSummary(event: EventSummaryPayload) {
    return {
      id: event.id,
      title: event.title,
      locationName: event.locationName,
      startTime: event.startTime,
      endTime: event.endTime,
      visibility: event.visibility,
      status: event.status,
      creator: event.creator,
      tags: event.tags.map((link) => link.tag),
    };
  }

  /**
   * Maps low-level Prisma errors raised inside a transaction to clean HTTP errors,
   * and passes through HTTP exceptions thrown by our own validation.
   */
  private toHttpError(error: unknown): Error {
    if (error instanceof HttpException) {
      return error;
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2034') {
        // Serialization failure / deadlock under Serializable isolation.
        return new ConflictException('The event was updated concurrently. Please retry.');
      }
      if (error.code === 'P2002') {
        return new ConflictException('You are already participating in this event');
      }
    }
    return error instanceof Error ? error : new Error(String(error));
  }
}
