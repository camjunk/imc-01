import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { DashboardService } from './dashboard.service.js';

describe('DashboardService', () => {
  it('returns totals grouped by device status', async () => {
    const count = vi.fn();
    const groupBy = vi.fn();
    const prisma = {
      $transaction: vi.fn().mockResolvedValue([
        12,
        [
          { status: 'ACTIVE', _count: { _all: 7 } },
          { status: 'MAINTENANCE', _count: { _all: 3 } },
          { status: 'OFFLINE', _count: { _all: 2 } },
        ],
      ]),
      device: { count, groupBy },
    } as unknown as PrismaService;
    const service = new DashboardService(prisma);

    await expect(service.getStats()).resolves.toEqual({
      total: 12,
      active: 7,
      maintenance: 3,
      offline: 2,
    });
    expect(groupBy).toHaveBeenCalledWith({
      by: ['status'],
      _count: { _all: true },
    });
  });

  it('returns zero for missing status groups', async () => {
    const prisma = {
      $transaction: vi.fn().mockResolvedValue([
        2,
        [{ status: 'ACTIVE', _count: { _all: 2 } }],
      ]),
      device: {
        count: vi.fn(),
        groupBy: vi.fn(),
      },
    } as unknown as PrismaService;
    const service = new DashboardService(prisma);

    await expect(service.getStats()).resolves.toEqual({
      total: 2,
      active: 2,
      maintenance: 0,
      offline: 0,
    });
  });
});
