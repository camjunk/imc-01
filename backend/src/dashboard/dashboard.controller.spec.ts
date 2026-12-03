import { describe, expect, it, vi } from 'vitest';
import { DashboardController } from './dashboard.controller.js';

describe('DashboardController', () => {
  it('returns dashboard stats in a successful Result wrapper', async () => {
    const stats = {
      total: 4,
      active: 2,
      maintenance: 1,
      offline: 1,
    };
    const service = {
      getStats: vi.fn().mockResolvedValue(stats),
    };
    const controller = new DashboardController(service as never);

    await expect(
      controller.getStats({
        id: 'admin-1',
        username: 'admin',
        role: 'ADMIN',
      }),
    ).resolves.toMatchObject({
      code: 0,
      message: 'success',
      data: stats,
    });
  });
});
