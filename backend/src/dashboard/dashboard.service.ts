import { Injectable } from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import {
  buildDeviceScopeWhere,
  resolveDeviceScope,
} from '../device/device-scope.js';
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

  async getStats(user: AuthUser): Promise<DashboardStats> {
    const scope = await resolveDeviceScope(this.prisma, user);
    const where = buildDeviceScopeWhere(scope);

    const [total, statusGroups] = await this.prisma.$transaction([
      this.prisma.device.count({ where }),
      this.prisma.device.groupBy({
        by: ['status'],
        where,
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
