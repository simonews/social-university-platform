import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventStatus, ParticipationStatus, Prisma, ReliabilityAction } from '@prisma/client';

import { buildPaginationMeta } from '../common/utils/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { BulkAttendanceDto } from './dto/bulk-attendance.dto';
import { ReliabilityHistoryQueryDto } from './dto/reliability-history-query.dto';
import { SingleAttendanceDto } from './dto/single-attendance.dto';

const SCORE_MIN = 0;
const SCORE_MAX = 100;

/**
 * The two terminal attendance outcomes a JOINED participant can be marked with.
 * `typeof ParticipationStatus.X` is used (value position) so this is a literal
 * type — `ParticipationStatus.X` directly is only valid in a value position.
 */
type MarkableStatus = typeof ParticipationStatus.ATTENDED | typeof ParticipationStatus.NO_SHOW;

/** Deterministic MVP scoring per terminal attendance outcome. */
const ATTENDANCE_DELTAS: Record<
  MarkableStatus,
  { action: ReliabilityAction; delta: number; reason: string }
> = {
  [ParticipationStatus.ATTENDED]: {
    action: ReliabilityAction.ATTENDED_EVENT,
    delta: 1,
    reason: 'Attended event',
  },
  [ParticipationStatus.NO_SHOW]: {
    action: ReliabilityAction.NO_SHOW,
    delta: -5,
    reason: 'Did not attend (no-show)',
  },
};

/** Public, non-sensitive user fields (never exposes email). */
const USER_SUMMARY_SELECT = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
  university: true,
  reliabilityScore: true,
} satisfies Prisma.UserSelect;

/** Participation row returned after a status change. */
const PARTICIPATION_SELECT = {
  id: true,
  eventId: true,
  userId: true,
  status: true,
  joinedAt: true,
  updatedAt: true,
} satisfies Prisma.EventParticipantSelect;

/** Lightweight event summary embedded in reliability history items. */
const HISTORY_EVENT_SELECT = {
  id: true,
  title: true,
  locationName: true,
  startTime: true,
  endTime: true,
  visibility: true,
  status: true,
} satisfies Prisma.EventSelect;

const HISTORY_SELECT = {
  id: true,
  action: true,
  scoreDelta: true,
  reason: true,
  createdAt: true,
  event: { select: HISTORY_EVENT_SELECT },
} satisfies Prisma.ReliabilityHistorySelect;

type UserSummary = Prisma.UserGetPayload<{ select: typeof USER_SUMMARY_SELECT }>;
type ParticipationRow = Prisma.EventParticipantGetPayload<{ select: typeof PARTICIPATION_SELECT }>;
type HistoryRow = Prisma.ReliabilityHistoryGetPayload<{ select: typeof HISTORY_SELECT }>;

// Exported because they appear in public service method return types, which the
// controllers re-expose (declaration emit must be able to name them).
export interface ReliabilityChange {
  userId: string;
  reliabilityScore: number;
  scoreDelta: number;
  action: ReliabilityAction;
}

export interface AttendanceSummaryItem {
  user: UserSummary;
  status: ParticipationStatus;
  joinedAt: Date;
}

@Injectable()
export class ReliabilityService {
  constructor(private readonly prisma: PrismaService) {}

  // --------------------------------------------------------------------------
  // Attendance confirmation
  // --------------------------------------------------------------------------

  async confirmBulkAttendance(eventId: string, currentUserId: string, dto: BulkAttendanceDto) {
    const attendedIds = dto.attendedUserIds ?? [];
    const noShowIds = dto.noShowUserIds ?? [];
    this.validateAttendanceInput(attendedIds, noShowIds);

    const result = await this.applyAttendance(eventId, currentUserId, attendedIds, noShowIds);
    return {
      event: result.event,
      markedAttended: attendedIds.length,
      markedNoShow: noShowIds.length,
      participants: result.participants,
      updatedReliability: result.updatedReliability,
    };
  }

  async confirmSingleAttendance(
    eventId: string,
    participantUserId: string,
    currentUserId: string,
    dto: SingleAttendanceDto,
  ) {
    const attendedIds = dto.status === ParticipationStatus.ATTENDED ? [participantUserId] : [];
    const noShowIds = dto.status === ParticipationStatus.NO_SHOW ? [participantUserId] : [];

    const result = await this.applyAttendance(eventId, currentUserId, attendedIds, noShowIds);
    return {
      event: result.event,
      participant: result.participants[0],
      reliability: result.updatedReliability[0],
    };
  }

  // --------------------------------------------------------------------------
  // Reliability reads
  // --------------------------------------------------------------------------

  async getUserReliability(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: USER_SUMMARY_SELECT,
    });
    if (!user) {
      throw new NotFoundException(`User ${userId} not found`);
    }
    return this.buildReliabilitySummary(user);
  }

  getMyReliability(currentUserId: string) {
    return this.getUserReliability(currentUserId);
  }

  async getMyReliabilityHistory(currentUserId: string, query: ReliabilityHistoryQueryDto) {
    const { page, limit, action } = query;
    const where: Prisma.ReliabilityHistoryWhereInput = { userId: currentUserId };
    if (action) {
      where.action = action;
    }

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.reliabilityHistory.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: HISTORY_SELECT,
      }),
      this.prisma.reliabilityHistory.count({ where }),
    ]);

    return {
      items: rows.map((row) => this.formatHistoryItem(row)),
      pagination: buildPaginationMeta(total, page, limit),
    };
  }

  async getEventAttendanceSummary(eventId: string, currentUserId: string) {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
      select: {
        id: true,
        title: true,
        creatorId: true,
        locationName: true,
        startTime: true,
        endTime: true,
        visibility: true,
        status: true,
      },
    });
    if (!event) {
      throw new NotFoundException(`Event ${eventId} not found`);
    }
    if (event.creatorId !== currentUserId) {
      throw new ForbiddenException('Only the event creator can view the attendance summary');
    }

    const participants = await this.prisma.eventParticipant.findMany({
      where: { eventId },
      orderBy: { joinedAt: 'asc' },
      select: { status: true, joinedAt: true, user: { select: USER_SUMMARY_SELECT } },
    });

    const grouped: Record<ParticipationStatus, AttendanceSummaryItem[]> = {
      [ParticipationStatus.JOINED]: [],
      [ParticipationStatus.WAITLISTED]: [],
      [ParticipationStatus.CANCELLED]: [],
      [ParticipationStatus.ATTENDED]: [],
      [ParticipationStatus.NO_SHOW]: [],
    };
    for (const participant of participants) {
      grouped[participant.status].push({
        user: participant.user,
        status: participant.status,
        joinedAt: participant.joinedAt,
      });
    }

    return {
      event: {
        id: event.id,
        title: event.title,
        locationName: event.locationName,
        startTime: event.startTime,
        endTime: event.endTime,
        visibility: event.visibility,
        status: event.status,
      },
      participants: grouped,
    };
  }

  // --------------------------------------------------------------------------
  // Core attendance transaction (all-or-nothing)
  // --------------------------------------------------------------------------

  private async applyAttendance(
    eventId: string,
    currentUserId: string,
    attendedIds: string[],
    noShowIds: string[],
  ) {
    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const event = await tx.event.findUnique({
            where: { id: eventId },
            select: {
              id: true,
              title: true,
              creatorId: true,
              status: true,
              startTime: true,
              endTime: true,
            },
          });
          if (!event) {
            throw new NotFoundException(`Event ${eventId} not found`);
          }
          if (event.creatorId !== currentUserId) {
            throw new ForbiddenException('Only the event creator can confirm attendance');
          }
          if (event.status === EventStatus.CANCELLED) {
            throw new ConflictException('Cannot confirm attendance for a cancelled event');
          }
          this.ensureAttendanceWindowOpen(event);

          // Load every targeted participation up-front and validate eligibility
          // before mutating anything, so the request is all-or-nothing.
          const targetIds = [...attendedIds, ...noShowIds];
          const participations = await tx.eventParticipant.findMany({
            where: { eventId, userId: { in: targetIds } },
            select: {
              id: true,
              userId: true,
              status: true,
              user: { select: { id: true, reliabilityScore: true } },
            },
          });
          const byUserId = new Map(participations.map((participation) => [participation.userId, participation]));

          for (const userId of targetIds) {
            const participation = byUserId.get(userId);
            if (!participation) {
              throw new BadRequestException(`User ${userId} is not a participant of this event`);
            }
            if (participation.status !== ParticipationStatus.JOINED) {
              throw new ConflictException(
                `User ${userId} is not eligible (status ${participation.status}); only JOINED participants can be marked`,
              );
            }
          }

          const participants: ParticipationRow[] = [];
          const updatedReliability: ReliabilityChange[] = [];

          const mark = async (userId: string, newStatus: MarkableStatus): Promise<void> => {
            const participation = byUserId.get(userId)!;
            const { action, delta, reason } = ATTENDANCE_DELTAS[newStatus];
            const newScore = this.clampScore(participation.user.reliabilityScore + delta);

            const updated = await tx.eventParticipant.update({
              where: { id: participation.id },
              data: { status: newStatus },
              select: PARTICIPATION_SELECT,
            });
            await tx.user.update({
              where: { id: userId },
              data: { reliabilityScore: newScore },
            });
            await tx.reliabilityHistory.create({
              data: { userId, eventId, action, scoreDelta: delta, reason },
            });

            participants.push(updated);
            updatedReliability.push({ userId, reliabilityScore: newScore, scoreDelta: delta, action });
          };

          for (const userId of attendedIds) {
            await mark(userId, ParticipationStatus.ATTENDED);
          }
          for (const userId of noShowIds) {
            await mark(userId, ParticipationStatus.NO_SHOW);
          }

          return {
            event: { id: event.id, title: event.title },
            participants,
            updatedReliability,
          };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      throw this.toHttpError(error);
    }
  }

  // --------------------------------------------------------------------------
  // Helpers
  // --------------------------------------------------------------------------

  private validateAttendanceInput(attendedIds: string[], noShowIds: string[]): void {
    if (attendedIds.length === 0 && noShowIds.length === 0) {
      throw new BadRequestException('Provide at least one user to mark as attended or no-show');
    }
    const all = [...attendedIds, ...noShowIds];
    if (new Set(all).size !== all.length) {
      throw new BadRequestException(
        'A user cannot be marked more than once (no duplicates within or across the attended/no-show lists)',
      );
    }
  }

  private ensureAttendanceWindowOpen(event: { startTime: Date; endTime: Date | null }): void {
    const deadline = event.endTime ?? event.startTime;
    if (Date.now() <= deadline.getTime()) {
      const boundary = event.endTime ? 'ended' : 'started';
      throw new ConflictException(`Attendance can only be confirmed after the event has ${boundary}`);
    }
  }

  private clampScore(score: number): number {
    return Math.min(SCORE_MAX, Math.max(SCORE_MIN, score));
  }

  private async buildReliabilitySummary(user: UserSummary) {
    const [attendedCount, noShowCount, lastHistory] = await this.prisma.$transaction([
      this.prisma.reliabilityHistory.count({
        where: { userId: user.id, action: ReliabilityAction.ATTENDED_EVENT },
      }),
      this.prisma.reliabilityHistory.count({
        where: { userId: user.id, action: ReliabilityAction.NO_SHOW },
      }),
      this.prisma.reliabilityHistory.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: HISTORY_SELECT,
      }),
    ]);

    return {
      user,
      reliabilityScore: user.reliabilityScore,
      totalEventsEvaluated: attendedCount + noShowCount,
      attendedCount,
      noShowCount,
      lastHistoryEntries: lastHistory.map((row) => this.formatHistoryItem(row)),
    };
  }

  private formatHistoryItem(row: HistoryRow) {
    return {
      id: row.id,
      action: row.action,
      scoreDelta: row.scoreDelta,
      reason: row.reason,
      createdAt: row.createdAt,
      event: row.event,
    };
  }

  /**
   * Maps low-level Prisma errors raised inside a transaction to clean HTTP
   * errors, and passes through HTTP exceptions thrown by our own validation.
   */
  private toHttpError(error: unknown): Error {
    if (error instanceof HttpException) {
      return error;
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2034') {
        return new ConflictException('Attendance was updated concurrently. Please retry.');
      }
    }
    return error instanceof Error ? error : new Error(String(error));
  }
}
