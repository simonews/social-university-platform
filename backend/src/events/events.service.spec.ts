import { BadRequestException, ValidationPipe } from '@nestjs/common';

import { asPrisma, createPrismaMock, type PrismaMock } from '../../test/prisma-mock';
import { CreateEventDto } from './dto/create-event.dto';
import { EventsService } from './events.service';

const future = new Date(Date.now() + 7 * 24 * 3_600_000).toISOString();
const farFuture = new Date(Date.now() + 8 * 24 * 3_600_000).toISOString();
const past = new Date(Date.now() - 24 * 3_600_000).toISOString();

const baseCreate = { title: 'Study Group', locationName: 'Library', startTime: future };

describe('EventsService.create validation', () => {
  let prisma: PrismaMock;
  let service: EventsService;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new EventsService(asPrisma(prisma));
  });

  it('rejects an event that starts in the past (and never opens a transaction)', async () => {
    await expect(
      service.create('user-1', { ...baseCreate, startTime: past } as never),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects endTime before startTime', async () => {
    await expect(
      service.create('user-1', { ...baseCreate, startTime: farFuture, endTime: future } as never),
    ).rejects.toThrow(/endTime must be after startTime/);
  });

  it('rejects latitude without longitude', async () => {
    await expect(
      service.create('user-1', { ...baseCreate, latitude: 44.5 } as never),
    ).rejects.toThrow(/together/);
  });

  it('rejects longitude without latitude', async () => {
    await expect(
      service.create('user-1', { ...baseCreate, longitude: 11.3 } as never),
    ).rejects.toThrow(/together/);
  });
});

describe('EventsService.update capacity rule', () => {
  let prisma: PrismaMock;
  let service: EventsService;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new EventsService(asPrisma(prisma));
  });

  it('rejects lowering maxParticipants below the current occupancy', async () => {
    prisma.event.findUnique.mockResolvedValue({
      id: 'e1',
      creatorId: 'user-1',
      status: 'ACTIVE',
      startTime: new Date(Date.now() + 7 * 24 * 3_600_000),
      endTime: null,
      tags: [],
    });
    prisma.eventParticipant.count.mockResolvedValue(5); // current occupancy

    await expect(
      service.update('e1', 'user-1', { maxParticipants: 2 } as never),
    ).rejects.toThrow(/cannot be lower/);
  });
});

describe('CreateEventDto rejects unknown fields', () => {
  const pipe = new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: true },
  });

  it('rejects a body containing creatorId (removed after Phase 6)', async () => {
    await expect(
      pipe.transform(
        { title: 'Valid Title', locationName: 'Somewhere', startTime: future, creatorId: 'spoofed' },
        { type: 'body', metatype: CreateEventDto, data: '' },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('accepts the same body without creatorId', async () => {
    const result = (await pipe.transform(
      { title: 'Valid Title', locationName: 'Somewhere', startTime: future },
      { type: 'body', metatype: CreateEventDto, data: '' },
    )) as CreateEventDto;
    expect(result.title).toBe('Valid Title');
  });
});
