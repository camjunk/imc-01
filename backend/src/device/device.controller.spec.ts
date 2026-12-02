import { describe, expect, it, vi } from 'vitest';
import { DeviceController } from './device.controller.js';

describe('DeviceController', () => {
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
      findAll: vi.fn().mockResolvedValue(devices),
    };
    const controller = new DeviceController(service as never);

    await expect(controller.findAll()).resolves.toMatchObject({
      code: 0,
      message: 'success',
      data: devices,
    });
  });
});
