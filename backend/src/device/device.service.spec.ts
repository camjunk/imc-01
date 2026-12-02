import { describe, expect, it, vi } from 'vitest';
import { HttpException, HttpStatus } from '@nestjs/common';
import QRCode from 'qrcode';
import { DeviceService } from './device.service.js';

describe('DeviceService', () => {
  it('returns a device by id', async () => {
    const device = {
      id: 'device-1',
      name: '服务器',
      model: 'R740',
      status: 'ACTIVE',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const prisma = {
      device: {
        findUnique: vi.fn().mockResolvedValue(device),
      },
    };
    const service = new DeviceService(prisma as never);

    await expect(service.findById('device-1')).resolves.toEqual(device);
    expect(prisma.device.findUnique).toHaveBeenCalledWith({
      where: { id: 'device-1' },
    });
  });

  it('returns 404 when a device does not exist', async () => {
    const prisma = {
      device: {
        findUnique: vi.fn().mockResolvedValue(null),
      },
    };
    const service = new DeviceService(prisma as never);

    await expect(service.findById('missing')).rejects.toMatchObject<
      HttpException
    >({
      status: HttpStatus.NOT_FOUND,
      response: expect.objectContaining({
        code: 40401,
        message: '设备不存在',
      }),
    });
  });

  it('generates a PNG Data URI for the scan URL', async () => {
    const previousFrontendUrl = process.env.FRONTEND_URL;
    process.env.FRONTEND_URL = 'http://localhost:5173/';
    const toDataUrl = vi
      .spyOn(QRCode, 'toDataURL')
      .mockResolvedValue('data:image/png;base64,abc');
    const prisma = {
      device: {
        findUnique: vi.fn().mockResolvedValue({ id: 'device-1' }),
      },
    };
    const service = new DeviceService(prisma as never);

    try {
      await expect(service.generateQrCode('device-1')).resolves.toBe(
        'data:image/png;base64,abc',
      );
      expect(toDataUrl).toHaveBeenCalledWith(
        'http://localhost:5173/scan/device-1',
        expect.objectContaining({
          type: 'image/png',
        }),
      );
    } finally {
      toDataUrl.mockRestore();
      if (previousFrontendUrl === undefined) {
        delete process.env.FRONTEND_URL;
      } else {
        process.env.FRONTEND_URL = previousFrontendUrl;
      }
    }
  });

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

  it('updates a device and returns the complete record', async () => {
    const updatedDevice = {
      id: 'device-1',
      name: '更新后的服务器',
      model: 'R750',
      status: 'MAINTENANCE',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const prisma = {
      device: {
        findUnique: vi.fn().mockResolvedValue({ id: 'device-1' }),
        update: vi.fn().mockResolvedValue(updatedDevice),
      },
    };
    const service = new DeviceService(prisma as never);

    await expect(
      service.update('device-1', {
        name: '更新后的服务器',
        model: 'R750',
        status: 'MAINTENANCE',
      }),
    ).resolves.toEqual(updatedDevice);
    expect(prisma.device.update).toHaveBeenCalledWith({
      where: { id: 'device-1' },
      data: {
        name: '更新后的服务器',
        model: 'R750',
        status: 'MAINTENANCE',
      },
    });
  });

  it('updates only the device status', async () => {
    const updatedDevice = {
      id: 'device-1',
      name: '服务器',
      model: 'R750',
      status: 'OFFLINE',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const prisma = {
      device: {
        findUnique: vi.fn().mockResolvedValue({ id: 'device-1' }),
        update: vi.fn().mockResolvedValue(updatedDevice),
      },
    };
    const service = new DeviceService(prisma as never);

    await expect(
      service.updateStatus('device-1', 'OFFLINE'),
    ).resolves.toEqual(updatedDevice);
    expect(prisma.device.update).toHaveBeenCalledWith({
      where: { id: 'device-1' },
      data: { status: 'OFFLINE' },
    });
  });

  it('physically deletes a device', async () => {
    const prisma = {
      device: {
        findUnique: vi.fn().mockResolvedValue({ id: 'device-1' }),
        delete: vi.fn().mockResolvedValue({ id: 'device-1' }),
      },
    };
    const service = new DeviceService(prisma as never);

    await expect(service.remove('device-1')).resolves.toEqual({
      id: 'device-1',
    });
    expect(prisma.device.delete).toHaveBeenCalledWith({
      where: { id: 'device-1' },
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
