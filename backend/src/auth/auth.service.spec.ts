import { HttpException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  const findUnique = vi.fn();
  const signAsync = vi.fn();
  const prisma = { user: { findUnique } } as unknown as PrismaService;
  const jwtService = { signAsync } as unknown as JwtService;
  let service: AuthService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new AuthService(prisma, jwtService);
  });

  it('returns a signed token for valid credentials', async () => {
    const password = await bcrypt.hash('123456', 4);
    findUnique.mockResolvedValue({
      id: 'user-1',
      username: 'admin',
      password,
      role: 'ADMIN',
    });
    signAsync.mockResolvedValue('signed-token');

    await expect(
      service.login({ username: 'admin', password: '123456' }),
    ).resolves.toEqual({ accessToken: 'signed-token', role: 'ADMIN' });
    expect(signAsync).toHaveBeenCalledWith({
      sub: 'user-1',
      username: 'admin',
      role: 'ADMIN',
    });
  });

  it('rejects invalid credentials', async () => {
    findUnique.mockResolvedValue(null);

    await expect(
      service.login({ username: 'admin', password: 'wrong' }),
    ).rejects.toBeInstanceOf(HttpException);
  });
});
