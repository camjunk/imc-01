import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import type { AuditLog, Device, Prisma, User } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import type { QueryAuditLogDto } from './query-audit-log.dto.js';

export interface CreateAuditLogInput {
  userId: string;
  username: string;
  action: string;
  targetId: string;
  details: unknown;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async findPage(
    query: QueryAuditLogDto,
  ): Promise<{ list: AuditLog[]; total: number }> {
    const startTime = query.startTime ? new Date(query.startTime) : undefined;
    const endTime = query.endTime ? new Date(query.endTime) : undefined;

    if (startTime && endTime && startTime > endTime) {
      throw new HttpException(
        {
          code: 40001,
          message: '结束时间不能早于开始时间',
          data: null,
          traceId: crypto.randomUUID(),
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    const createdAt: Prisma.DateTimeFilter = {};
    if (startTime) createdAt.gte = startTime;
    if (endTime) createdAt.lte = endTime;
    const where: Prisma.AuditLogWhereInput = startTime || endTime
      ? { createdAt }
      : {};

    const [list, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return { list, total };
  }

  async create(input: CreateAuditLogInput): Promise<AuditLog> {
    return this.prisma.auditLog.create({
      data: {
        userId: input.userId,
        username: input.username,
        action: input.action,
        targetId: input.targetId,
        details: JSON.stringify(input.details),
      },
    });
  }

  async findDeviceSnapshot(targetId: string): Promise<Device | null> {
    return this.prisma.device.findUnique({
      where: { id: targetId },
    });
  }

  /** 用户 before 快照，剔除 password。 */
  async findUserSnapshot(targetId: string): Promise<Omit<User, 'password'> | null> {
    return this.prisma.user.findUnique({
      where: { id: targetId },
      select: {
        id: true,
        username: true,
        role: true,
        machineRooms: true,
        projects: true,
      },
    });
  }
}
