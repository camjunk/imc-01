import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { DashboardService } from './dashboard.service.js';

const admin = { id: 'admin-1', username: 'admin', role: 'ADMIN' } as const;
const user = { id: 'user-1', username: 'user', role: 'USER' } as const;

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

    await expect(service.getStats(admin)).resolves.toEqual({
      total: 12,
      active: 7,
      maintenance: 3,
      offline: 2,
    });
    expect(groupBy).toHaveBeenCalledWith({
      by: ['status'],
      where: {},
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

    await expect(service.getStats(admin)).resolves.toEqual({
      total: 2,
      active: 2,
      maintenance: 0,
      offline: 0,
    });
  });

  it('scopes statistics for a USER with configured machine rooms', async () => {
    const count = vi.fn();
    const groupBy = vi.fn();
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({ machineRooms: 'A机房' }),
      },
      $transaction: vi.fn().mockResolvedValue([
        5,
        [{ status: 'ACTIVE', _count: { _all: 5 } }],
      ]),
      device: { count, groupBy },
    } as unknown as PrismaService;
    const service = new DashboardService(prisma);

    await expect(service.getStats(user)).resolves.toEqual({
      total: 5,
      active: 5,
      maintenance: 0,
      offline: 0,
    });
    expect(count).toHaveBeenCalledWith({
      where: { OR: [{ machineRoom: { in: ['A机房'] } }] },
    });
    expect(groupBy).toHaveBeenCalledWith({
      by: ['status'],
      where: { OR: [{ machineRoom: { in: ['A机房'] } }] },
      _count: { _all: true },
    });
  });
});
