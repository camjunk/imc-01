import { Injectable } from '@nestjs/common';
import type { Device } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateDeviceDto } from './create-device.dto.js';
import type { QueryDeviceDto } from './query-device.dto.js';
import type { Prisma } from '@prisma/client';

export interface DevicePage {
  list: Device[];
  total: number;
}

@Injectable()
export class DeviceService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<Device[]> {
    return this.prisma.device.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findPage(query: QueryDeviceDto): Promise<DevicePage> {
    const where: Prisma.DeviceWhereInput = {};

    if (query.name) {
      where.name = { contains: query.name };
    }
    if (query.status) {
      where.status = query.status;
    }

    const [list, total] = await this.prisma.$transaction([
      this.prisma.device.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.device.count({ where }),
    ]);

    return { list, total };
  }

  async create(input: CreateDeviceDto): Promise<Device> {
    return this.prisma.device.create({
      data: {
        name: input.name,
        model: input.model,
        status: input.status,
      },
    });
  }
}
