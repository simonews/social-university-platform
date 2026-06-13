import { UnauthorizedException } from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';

import { asPrisma, createPrismaMock, type PrismaMock } from '../../test/prisma-mock';
import { AuthService } from './auth.service';

const jwtMock = { signAsync: jest.fn().mockResolvedValue('signed.jwt.token') };

function makeUserRow(passwordHash: string) {
  return {
    id: 'u1',
    email: 'mario@studio.unibo.it',
    username: 'mario',
    displayName: 'Mario',
    avatarUrl: null,
    bio: null,
    university: 'Università di Bologna',
    course: null,
    reliabilityScore: 100,
    createdAt: new Date(),
    passwordHash,
  };
}

describe('AuthService.login', () => {
  let prisma: PrismaMock;
  let service: AuthService;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new AuthService(asPrisma(prisma), jwtMock as unknown as JwtService);
    jwtMock.signAsync.mockClear();
  });

  it('throws a generic UnauthorizedException when the user does not exist', async () => {
    prisma.user.findFirst.mockResolvedValue(null);
    await expect(
      service.login({ emailOrUsername: 'ghost', password: 'whatever' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('uses an identical message whether the user is missing or the password is wrong', async () => {
    prisma.user.findFirst.mockResolvedValue(null);
    const missingMessage = await service
      .login({ emailOrUsername: 'ghost', password: 'whatever' })
      .catch((error: Error) => error.message);

    const passwordHash = await bcrypt.hash('Password123', 10);
    prisma.user.findFirst.mockResolvedValue(makeUserRow(passwordHash));
    const wrongPasswordMessage = await service
      .login({ emailOrUsername: 'mario', password: 'WrongPass1' })
      .catch((error: Error) => error.message);

    expect(missingMessage).toBe(wrongPasswordMessage);
  });

  it('returns the user without passwordHash plus a token on success', async () => {
    const passwordHash = await bcrypt.hash('Password123', 10);
    prisma.user.findFirst.mockResolvedValue(makeUserRow(passwordHash));

    const result = await service.login({ emailOrUsername: 'mario', password: 'Password123' });

    expect(result.accessToken).toBe('signed.jwt.token');
    expect(result.user.username).toBe('mario');
    expect((result.user as Record<string, unknown>).passwordHash).toBeUndefined();
  });
});
