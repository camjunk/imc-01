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

  it('creates a device through Prisma', async () => {
    const device = {
      id: '550e8400-e29b-41d4-a716-446655440001',
      name: '服务器',
      model: 'R740',
      status: 'ACTIVE',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const prisma = {
      device: {
        create: vi.fn().mockResolvedValue(device),
      },
    };
    const service = new DeviceService(prisma as never);

    await expect(
      service.create({
        name: '服务器',
        model: 'R740',
        status: 'ACTIVE',
      }),
    ).resolves.toEqual(device);
    expect(prisma.device.create).toHaveBeenCalledWith({
      data: {
        name: '服务器',
        model: 'R740',
        status: 'ACTIVE',
      },
    });
  });

  it('returns a paged Device result with filters', async () => {
    const devices = [
      {
        id: '550e8400-e29b-41d4-a716-446655440002',
        name: '核心交换机',
        model: 'S5700',
        status: 'ACTIVE',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
    const where = {
      name: { contains: '交换' },
      status: 'ACTIVE',
    };
    const prisma = {
      $transaction: vi.fn().mockResolvedValue([devices, 1]),
      device: {
        findMany: vi.fn(),
        count: vi.fn(),
      },
    };
    prisma.device.findMany.mockReturnValue(devices);
    prisma.device.count.mockReturnValue(1);
    const service = new DeviceService(prisma as never);

    await expect(service.findPage({
      page: 2,
      pageSize: 10,
      name: '交换',
      status: 'ACTIVE',
    })).resolves.toEqual({ list: devices, total: 1 });
  });
});
