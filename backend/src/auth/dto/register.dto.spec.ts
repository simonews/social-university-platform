import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { RegisterDto } from './register.dto';

const VALID = {
  email: 'mario.rossi@studio.unibo.it',
  username: 'mario.rossi',
  displayName: 'Mario Rossi',
  password: 'Password123',
  university: 'Alma Mater Studiorum - Università di Bologna',
};

function validate(payload: Record<string, unknown>) {
  const dto = plainToInstance(RegisterDto, payload);
  return validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
}

function hasErrorOn(payload: Record<string, unknown>, property: string): boolean {
  return validate(payload).some((error) => error.property === property);
}

describe('RegisterDto validation', () => {
  it('accepts a valid payload', () => {
    expect(validate(VALID)).toHaveLength(0);
  });

  describe('password strength', () => {
    it.each([
      ['too short', 'Ab1'],
      ['no uppercase', 'password123'],
      ['no lowercase', 'PASSWORD123'],
      ['no digit', 'PasswordOnly'],
    ])('rejects a weak password (%s)', (_label, password) => {
      expect(hasErrorOn({ ...VALID, password }, 'password')).toBe(true);
    });

    it.each(['Password123', 'Str0ngPass', 'aB3aaaaa'])(
      'accepts a strong password (%s)',
      (password) => {
        expect(hasErrorOn({ ...VALID, password }, 'password')).toBe(false);
      },
    );
  });

  it('rejects an invalid email', () => {
    expect(hasErrorOn({ ...VALID, email: 'not-an-email' }, 'email')).toBe(true);
  });

  it('rejects a username with illegal characters', () => {
    expect(hasErrorOn({ ...VALID, username: 'mario rossi!' }, 'username')).toBe(true);
  });

  it('rejects a university outside the controlled list', () => {
    expect(hasErrorOn({ ...VALID, university: 'Hogwarts' }, 'university')).toBe(true);
  });

  it('accepts another supported university', () => {
    expect(hasErrorOn({ ...VALID, university: 'Università della Calabria' }, 'university')).toBe(false);
  });

  it('rejects unknown properties (e.g. an injected role)', () => {
    expect(validate({ ...VALID, role: 'ADMIN' }).length).toBeGreaterThan(0);
  });
});
