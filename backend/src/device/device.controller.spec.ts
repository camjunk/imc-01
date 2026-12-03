import { describe, expect, it, vi } from 'vitest';
import { HttpException, HttpStatus } from '@nestjs/common';
import { DeviceController } from './device.controller.js';

describe('DeviceController', () => {
  it('returns a device detail in a successful Result wrapper', async () => {
    const device = {
      id: 'device-1',
      name: '交换机',
      model: 'S5700',
      status: 'ACTIVE',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const service = {
      findById: vi.fn().mockResolvedValue(device),
    };
    const controller = new DeviceController(service as never);

    await expect(controller.findOne('device-1')).resolves.toMatchObject({
      code: 0,
      message: 'success',
      data: device,
    });
  });

  it('returns a QR code Data URI in a successful Result wrapper', async () => {
    const dataUri = 'data:image/png;base64,abc';
    const service = {
      generateQrCode: vi.fn().mockResolvedValue(dataUri),
    };
    const controller = new DeviceController(service as never);

    await expect(controller.getQrCode('device-1')).resolves.toMatchObject({
      code: 0,
      message: 'success',
      data: dataUri,
    });
  });

  it('returns devices in a successful Result wrapper', async () => {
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
    const service = {
      findPage: vi.fn().mockResolvedValue({ list: devices, total: devices.length }),
    };
    const controller = new DeviceController(service as never);

    await expect(controller.findAll(
      {
        page: 1,
        pageSize: 10,
      },
      { id: 'admin-1', username: 'admin', role: 'ADMIN' },
    )).resolves.toMatchObject({
      code: 0,
      message: 'success',
      data: { list: devices, total: 1 },
    });
  });

  it('creates a device in a successful Result wrapper', async () => {
    const device = {
      id: '550e8400-e29b-41d4-a716-446655440001',
      name: '服务器',
      model: 'R740',
      status: 'ACTIVE',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const service = {
      create: vi.fn().mockResolvedValue(device),
    };
    const controller = new DeviceController(service as never);

    await expect(
      controller.create({
        name: '服务器',
        model: 'R740',
        status: 'ACTIVE',
      }),
    ).resolves.toMatchObject({
      code: 0,
      message: 'success',
      data: device,
    });
  });

  it('updates a device in a successful Result wrapper', async () => {
    const device = {
      id: 'device-1',
      name: '核心交换机',
      model: 'S6700',
      status: 'MAINTENANCE',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const service = {
      update: vi.fn().mockResolvedValue(device),
    };
    const controller = new DeviceController(service as never);

    await expect(
      controller.update('device-1', {
        model: 'S6700',
        status: 'MAINTENANCE',
      }),
    ).resolves.toMatchObject({
      code: 0,
      message: 'success',
      data: device,
    });
  });

  it('rejects an empty update payload', async () => {
    const service = {
      update: vi.fn(),
    };
    const controller = new DeviceController(service as never);

    await expect(controller.update('device-1', {})).rejects.toMatchObject({
      status: HttpStatus.BAD_REQUEST,
    });
    expect(service.update).not.toHaveBeenCalled();
  });

  it('updates a device status in a successful Result wrapper', async () => {
    const device = {
      id: 'device-1',
      name: '服务器',
      model: 'R740',
      status: 'OFFLINE',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const service = {
      updateStatus: vi.fn().mockResolvedValue(device),
    };
    const controller = new DeviceController(service as never);

    await expect(
      controller.updateStatus('device-1', { status: 'OFFLINE' }),
    ).resolves.toMatchObject({
      code: 0,
      data: device,
    });
  });

  it('removes a device in a successful Result wrapper', async () => {
    const service = {
      remove: vi.fn().mockResolvedValue({ id: 'device-1' }),
    };
    const controller = new DeviceController(service as never);

    await expect(controller.remove('device-1')).resolves.toMatchObject({
      code: 0,
      message: '设备删除成功',
      data: { id: 'device-1' },
    });
  });

  it('rejects an invalid Device status', async () => {
    const service = {
      create: vi.fn(),
    };
    const controller = new DeviceController(service as never);

    await expect(
      controller.create({
        name: '服务器',
        model: 'R740',
        status: 'INVALID',
      } as never),
    ).rejects.toMatchObject({
      status: HttpStatus.BAD_REQUEST,
    });
    expect(service.create).not.toHaveBeenCalled();
  });

  it('rejects empty required fields', async () => {
    const service = {
      create: vi.fn(),
    };
    const controller = new DeviceController(service as never);

    await expect(
      controller.create({
        name: ' ',
        model: '',
        status: 'ACTIVE',
      }),
    ).rejects.toBeInstanceOf(HttpException);
    expect(service.create).not.toHaveBeenCalled();
  });
});
