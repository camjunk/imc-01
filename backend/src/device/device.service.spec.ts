import { describe, expect, it, vi } from 'vitest';
import { DeviceService } from './device.service.js';

describe('DeviceService', () => {
  it('returns all devices from Prisma', async () => {
    const devices = [
      {
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: '交换机',
        model: 'S5700',
        status: 'ACTIVE',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
    const prisma = {
      device: {
        findMany: vi.fn().mockResolvedValue(devices),
      },
    };
    const service = new DeviceService(prisma as never);

    await expect(service.findAll()).resolves.toEqual(devices);
    expect(prisma.device.findMany).toHaveBeenCalledWith({
      orderBy: { createdAt: 'desc' },
    });
  });

  it('returns an empty array when no devices exist', async () => {
    const prisma = {
      device: {
        findMany: vi.fn().mockResolvedValue([]),
      },
    };
    const service = new DeviceService(prisma as never);

    await expect(service.findAll()).resolves.toEqual([]);
  });
});
