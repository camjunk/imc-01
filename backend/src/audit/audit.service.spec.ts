import { HttpException, HttpStatus } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from './audit.service.js';

describe('AuditService', () => {
  it('serializes audit details when creating a log', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'audit-1' });
    const prisma = {
      auditLog: { create },
    } as unknown as PrismaService;
    const service = new AuditService(prisma);

    await service.create({
      userId: 'user-1',
      username: 'admin',
      action: 'UPDATE',
      targetId: 'device-1',
      details: {
        before: { name: '旧名称' },
        after: { name: '新名称' },
      },
    });

    expect(create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: 'user-1',
        username: 'admin',
        action: 'UPDATE',
        targetId: 'device-1',
        details: JSON.stringify({
          before: { name: '旧名称' },
          after: { name: '新名称' },
        }),
      }),
    });
  });

  it('queries logs by time range with pagination', async () => {
    const logs = [{ id: 'audit-1' }];
    const findMany = vi.fn();
    const count = vi.fn();
    const prisma = {
      $transaction: vi.fn().mockResolvedValue([logs, 1]),
      auditLog: { findMany, count },
    } as unknown as PrismaService;
    const service = new AuditService(prisma);

    await expect(service.findPage({
      page: 2,
      pageSize: 20,
      startTime: '2026-12-01T00:00:00.000Z',
      endTime: '2026-12-02T23:59:59.999Z',
    })).resolves.toEqual({ list: logs, total: 1 });
    expect(findMany).toHaveBeenCalledWith({
      where: {
        createdAt: {
          gte: new Date('2026-12-01T00:00:00.000Z'),
          lte: new Date('2026-12-02T23:59:59.999Z'),
        },
      },
      skip: 20,
      take: 20,
      orderBy: { createdAt: 'desc' },
    });
  });

  it('rejects an inverted time range', async () => {
    const service = new AuditService({} as PrismaService);

    await expect(service.findPage({
      page: 1,
      pageSize: 10,
      startTime: '2026-12-03T00:00:00.000Z',
      endTime: '2026-12-02T00:00:00.000Z',
    })).rejects.toMatchObject<HttpException>({
      status: HttpStatus.BAD_REQUEST,
    });
  });
});
