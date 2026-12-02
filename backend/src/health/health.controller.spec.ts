import { HttpException, HttpStatus } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { HealthController } from './health.controller.js';

describe('HealthController', () => {
  it('returns a successful Result when the database is reachable', async () => {
    const prisma = {
      $queryRaw: vi.fn().mockResolvedValue([{ '1': 1 }]),
    };
    const controller = new HealthController(prisma as never);

    await expect(controller.getHealth()).resolves.toMatchObject({
      code: 0,
      message: 'success',
      data: {
        status: 'ok',
        database: 'connected',
      },
    });
  });

  it('returns 503 with an error Result when the database is unreachable', async () => {
    const prisma = {
      $queryRaw: vi.fn().mockRejectedValue(new Error('connection failed')),
    };
    const controller = new HealthController(prisma as never);

    await expect(controller.getHealth()).rejects.toMatchObject({
      status: HttpStatus.SERVICE_UNAVAILABLE,
    });

    try {
      await controller.getHealth();
    } catch (error) {
      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getResponse()).toMatchObject({
        code: 50000,
        message: 'Database connection failed',
      });
    }
  });
});
