import { BadRequestException, NotFoundException, ValidationPipe } from '@nestjs/common';

import { asPrisma, createPrismaMock, type PrismaMock } from '../../test/prisma-mock';
import { ParticipantsQueryDto } from './dto/participants-query.dto';
import { ParticipationService } from './participation.service';

const future = new Date(Date.now() + 7 * 24 * 3_600_000);

const eventSummary = {
  id: 'e1',
  title: 'Study',
  locationName: 'Library',
  startTime: future,
  endTime: null,
  visibility: 'PUBLIC',
  status: 'ACTIVE',
  creator: {
    id: 'c1',
    username: 'creator',
    displayName: 'Creator',
    avatarUrl: null,
    university: 'Uni',
    reliabilityScore: 100,
  },
  tags: [],
};

const participationRow = (status: string) => ({
  id: 'p1',
  eventId: 'e1',
  userId: 'u1',
  status,
  joinedAt: future,
  updatedAt: future,
});

describe('ParticipationService.joinEvent', () => {
  let prisma: PrismaMock;
  let service: ParticipationService;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new ParticipationService(asPrisma(prisma));
  });

  it('joins an event that has capacity as JOINED', async () => {
    prisma.event.findUnique.mockResolvedValue({
      id: 'e1',
      status: 'ACTIVE',
      startTime: future,
      maxParticipants: 5,
    });
    prisma.eventParticipant.findUnique.mockResolvedValue(null);
    prisma.eventParticipant.count.mockResolvedValueOnce(0).mockResolvedValueOnce(1);
    prisma.eventParticipant.create.mockResolvedValue(participationRow('JOINED'));
    prisma.event.findUniqueOrThrow.mockResolvedValue(eventSummary);

    const result = await service.joinEvent('e1', 'u1');

    expect(result.status).toBe('JOINED');
    expect(result.waitlistPosition).toBeNull();
    expect(result.participantsCount).toBe(1);
    expect(prisma.eventParticipant.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'JOINED' }) }),
    );
  });

  it('waitlists when the event is full and reports position 1', async () => {
    prisma.event.findUnique.mockResolvedValue({
      id: 'e1',
      status: 'ACTIVE',
      startTime: future,
      maxParticipants: 1,
    });
    prisma.eventParticipant.findUnique.mockResolvedValue(null);
    // decide(occupancy=1, full) -> after-write occupancy(1) -> waitlist-ahead(0)
    prisma.eventParticipant.count
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(0);
    prisma.eventParticipant.create.mockResolvedValue(participationRow('WAITLISTED'));
    prisma.event.findUniqueOrThrow.mockResolvedValue(eventSummary);

    const result = await service.joinEvent('e1', 'u1');

    expect(result.status).toBe('WAITLISTED');
    expect(result.waitlistPosition).toBe(1);
    expect(result.availableSpots).toBe(0);
  });
});

describe('ParticipationService.leaveEvent', () => {
  let prisma: PrismaMock;
  let service: ParticipationService;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new ParticipationService(asPrisma(prisma));
  });

  it('promotes the earliest WAITLISTED user when a JOINED user leaves', async () => {
    prisma.event.findUnique.mockResolvedValue({
      id: 'e1',
      status: 'ACTIVE',
      startTime: future,
      maxParticipants: 1,
    });
    prisma.eventParticipant.findUnique.mockResolvedValue({ id: 'p1', status: 'JOINED' });
    prisma.eventParticipant.update
      .mockResolvedValueOnce(participationRow('CANCELLED')) // leaver -> CANCELLED
      .mockResolvedValueOnce({ id: 'p2' }); // promoted -> JOINED
    prisma.eventParticipant.findFirst.mockResolvedValue({
      id: 'p2',
      user: {
        id: 'u2',
        username: 'next',
        displayName: 'Next',
        avatarUrl: null,
        university: 'Uni',
        reliabilityScore: 100,
      },
    });
    prisma.eventParticipant.count.mockResolvedValue(1);
    prisma.event.findUniqueOrThrow.mockResolvedValue(eventSummary);

    const result = await service.leaveEvent('e1', 'u1');

    expect(result.status).toBe('CANCELLED');
    expect(result.promotedUser?.username).toBe('next');
    expect(prisma.eventParticipant.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: 'WAITLISTED' }),
        orderBy: { joinedAt: 'asc' },
      }),
    );
    expect(prisma.eventParticipant.update).toHaveBeenCalledTimes(2);
  });
});

describe('ParticipationService.listEventParticipants visibility', () => {
  let prisma: PrismaMock;
  let service: ParticipationService;
  const query = { page: 1, limit: 20 } as ParticipantsQueryDto;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new ParticipationService(asPrisma(prisma));
  });

  it('hides a PRIVATE event from an anonymous caller (404)', async () => {
    prisma.event.findUnique.mockResolvedValue({ id: 'e1', visibility: 'PRIVATE', creatorId: 'owner' });
    await expect(
      service.listEventParticipants('e1', query, undefined),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('hides a PRIVATE event from a non-creator (404)', async () => {
    prisma.event.findUnique.mockResolvedValue({ id: 'e1', visibility: 'PRIVATE', creatorId: 'owner' });
    await expect(
      service.listEventParticipants('e1', query, { id: 'intruder', username: 'x', email: 'x@y.z' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('lets the creator view a PRIVATE event participant list', async () => {
    prisma.event.findUnique.mockResolvedValue({ id: 'e1', visibility: 'PRIVATE', creatorId: 'owner' });
    prisma.eventParticipant.findMany.mockResolvedValue([]);
    prisma.eventParticipant.count.mockResolvedValue(0);

    const result = await service.listEventParticipants('e1', query, {
      id: 'owner',
      username: 'owner',
      email: 'owner@y.z',
    });

    expect(result.items).toEqual([]);
    expect(result.pagination.total).toBe(0);
  });
});

describe('Participation query DTOs reject an injected userId', () => {
  const pipe = new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: true },
  });

  it('rejects userId in the participants query', async () => {
    await expect(
      pipe.transform({ userId: 'spoof' }, { type: 'query', metatype: ParticipantsQueryDto, data: '' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
