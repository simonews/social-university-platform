/**
 * Test-only mock of PrismaService.
 *
 * Each model exposes jest.fn()s; set their return values per test. `$transaction`
 * supports both forms the services use:
 *   - interactive: $transaction(fn, opts)  -> fn is invoked with this same mock
 *   - batch:       $transaction([p1, p2])  -> Promise.all of the array
 *
 * This file lives under `test/` and is excluded from the production build.
 */
import type { PrismaService } from '../src/prisma/prisma.service';

function model() {
  return {
    findUnique: jest.fn(),
    findUniqueOrThrow: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
    deleteMany: jest.fn(),
    count: jest.fn(),
  };
}

export function createPrismaMock() {
  const mock = {
    event: model(),
    eventParticipant: model(),
    user: model(),
    tag: model(),
    eventTag: model(),
    reliabilityHistory: model(),
    $transaction: jest.fn(),
  };

  mock.$transaction.mockImplementation((arg: unknown) =>
    Array.isArray(arg)
      ? Promise.all(arg)
      : (arg as (tx: typeof mock) => unknown)(mock),
  );

  return mock;
}

export type PrismaMock = ReturnType<typeof createPrismaMock>;

/** Cast the mock to the PrismaService type so it can be injected into services. */
export function asPrisma(mock: PrismaMock): PrismaService {
  return mock as unknown as PrismaService;
}
