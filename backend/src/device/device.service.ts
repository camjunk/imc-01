import { Injectable } from '@nestjs/common';
import type { Device } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateDeviceDto } from './create-device.dto.js';

@Injectable()
export class DeviceService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<Device[]> {
    return this.prisma.device.findMany({
      orderBy: { createdAt: 'desc' },
    });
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
