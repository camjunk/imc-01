import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import type { Device } from '@prisma/client';
import QRCode from 'qrcode';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateDeviceDto } from './create-device.dto.js';
import type { QueryDeviceDto } from './query-device.dto.js';
import type { UpdateDeviceDto } from './update-device.dto.js';
import type { Prisma } from '@prisma/client';
import type { DeviceStatus } from './create-device.dto.js';

export interface DevicePage {
  list: Device[];
  total: number;
}

@Injectable()
export class DeviceService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Device> {
    const device = await this.prisma.device.findUnique({
      where: { id },
    });

    if (!device) {
      throw new HttpException(
        {
          code: 40401,
          message: '设备不存在',
          data: null,
          traceId: crypto.randomUUID(),
        },
        HttpStatus.NOT_FOUND,
      );
    }

    return device;
  }

  async generateQrCode(id: string): Promise<string> {
    const device = await this.findById(id);
    const frontendUrl = (
      process.env.FRONTEND_URL ??
      process.env.FRONTEND_ORIGIN ??
      'http://localhost:5173'
    ).replace(/\/+$/, '');

    return QRCode.toDataURL(`${frontendUrl}/scan/${device.id}`, {
      type: 'image/png',
      width: 300,
      margin: 2,
    });
  }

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

  async update(id: string, input: UpdateDeviceDto): Promise<Device> {
    await this.findById(id);

    return this.prisma.device.update({
      where: { id },
      data: input,
    });
  }

  async updateStatus(id: string, status: DeviceStatus): Promise<Device> {
    await this.findById(id);

    return this.prisma.device.update({
      where: { id },
      data: { status },
    });
  }

  async updateImageUrl(id: string, imageUrl: string): Promise<Device> {
    return this.prisma.device.update({
      where: { id },
      data: { imageUrl },
    });
  }

  async remove(id: string): Promise<{ id: string }> {
    await this.findById(id);
    await this.prisma.device.delete({
      where: { id },
    });

    return { id };
  }
}
