import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export interface DashboardStats {
  total: number;
  active: number;
  maintenance: number;
  offline: number;
}

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getStats(): Promise<DashboardStats> {
    const [total, statusGroups] = await this.prisma.$transaction([
      this.prisma.device.count(),
      this.prisma.device.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
    ]);

    const counts = new Map(
      statusGroups.map((group) => [group.status, group._count._all]),
    );

    return {
      total,
      active: counts.get('ACTIVE') ?? 0,
      maintenance: counts.get('MAINTENANCE') ?? 0,
      offline: counts.get('OFFLINE') ?? 0,
    };
  }
}
