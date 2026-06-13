import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';

import { asPrisma, createPrismaMock, type PrismaMock } from '../../test/prisma-mock';
import { ReliabilityService } from './reliability.service';

const pastStart = new Date(Date.now() - 3 * 3_600_000);
const pastEnd = new Date(Date.now() - 1 * 3_600_000);
const futureStart = new Date(Date.now() + 3 * 3_600_000);

const endedEvent = (over: Record<string, unknown> = {}) => ({
  id: 'e1',
  title: 'Seminar',
  creatorId: 'creator',
  status: 'ACTIVE',
  startTime: pastStart,
  endTime: pastEnd,
  ...over,
});

const participationRow = (status: string) => ({
  id: 'p1',
  eventId: 'e1',
  userId: 'u1',
  status,
  joinedAt: pastStart,
  updatedAt: pastStart,
});

describe('ReliabilityService attendance confirmation', () => {
  let prisma: PrismaMock;
  let service: ReliabilityService;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new ReliabilityService(asPrisma(prisma));
  });

  function setupMarkable(reliabilityScore: number, eventOverride: Record<string, unknown> = {}) {
    prisma.event.findUnique.mockResolvedValue(endedEvent(eventOverride));
    prisma.eventParticipant.findMany.mockResolvedValue([
      { id: 'p1', userId: 'u1', status: 'JOINED', user: { id: 'u1', reliabilityScore } },
    ]);
    prisma.eventParticipant.update.mockResolvedValue(participationRow('ATTENDED'));
    prisma.user.update.mockResolvedValue({});
    prisma.reliabilityHistory.create.mockResolvedValue({});
  }

  it('rejects confirmation before the event has ended (409)', async () => {
    prisma.event.findUnique.mockResolvedValue(endedEvent({ startTime: futureStart, endTime: null }));
    await expect(
      service.confirmBulkAttendance('e1', 'creator', { attendedUserIds: ['u1'] }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects a caller who is not the event creator (403)', async () => {
    prisma.event.findUnique.mockResolvedValue(endedEvent());
    await expect(
      service.confirmBulkAttendance('e1', 'not-creator', { attendedUserIds: ['u1'] }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('marks JOINED -> ATTENDED, writes history (+1) and updates the score', async () => {
    setupMarkable(50);

    const result = await service.confirmBulkAttendance('e1', 'creator', { attendedUserIds: ['u1'] });

    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: { reliabilityScore: 51 },
    });
    expect(prisma.reliabilityHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'ATTENDED_EVENT', scoreDelta: 1, eventId: 'e1' }),
      }),
    );
    expect(result.markedAttended).toBe(1);
    expect(result.updatedReliability[0].reliabilityScore).toBe(51);
  });

  it('marks JOINED -> NO_SHOW, writes history (-5) and decreases the score', async () => {
    setupMarkable(50);
    prisma.eventParticipant.update.mockResolvedValue(participationRow('NO_SHOW'));

    const result = await service.confirmBulkAttendance('e1', 'creator', { noShowUserIds: ['u1'] });

    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: { reliabilityScore: 45 },
    });
    expect(result.updatedReliability[0].action).toBe('NO_SHOW');
  });

  it('clamps the score at 100 (attending at 100 stays 100)', async () => {
    setupMarkable(100);
    await service.confirmBulkAttendance('e1', 'creator', { attendedUserIds: ['u1'] });
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: { reliabilityScore: 100 },
    });
  });

  it('clamps the score at 0 (a no-show at 3 floors at 0)', async () => {
    setupMarkable(3);
    prisma.eventParticipant.update.mockResolvedValue(participationRow('NO_SHOW'));
    await service.confirmBulkAttendance('e1', 'creator', { noShowUserIds: ['u1'] });
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: { reliabilityScore: 0 },
    });
  });

  it('fails the whole bulk when any user is not a participant, writing nothing', async () => {
    prisma.event.findUnique.mockResolvedValue(endedEvent());
    prisma.eventParticipant.findMany.mockResolvedValue([
      { id: 'p1', userId: 'u1', status: 'JOINED', user: { id: 'u1', reliabilityScore: 50 } },
    ]); // 'u2' is not a participant

    await expect(
      service.confirmBulkAttendance('e1', 'creator', { attendedUserIds: ['u1', 'u2'] }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(prisma.eventParticipant.update).not.toHaveBeenCalled();
    expect(prisma.user.update).not.toHaveBeenCalled();
    expect(prisma.reliabilityHistory.create).not.toHaveBeenCalled();
  });
});
