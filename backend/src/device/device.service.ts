import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import type { Device } from '@prisma/client';
import QRCode from 'qrcode';
import type { AuthUser } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateDeviceDto } from './create-device.dto.js';
import type { QueryDeviceDto } from './query-device.dto.js';
import type { UpdateDeviceDto } from './update-device.dto.js';
import type { Prisma } from '@prisma/client';
import type { DeviceStatus } from './create-device.dto.js';
import { pickDeviceTextFields } from './device-fields.js';
import {
  buildDeviceScopeWhere,
  resolveDeviceScope,
} from './device-scope.js';

export interface DevicePage {
  list: Device[];
  total: number;
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object'
    && error !== null
    && (error as { code?: unknown }).code === 'P2002'
  );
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

  async findPage(
    query: QueryDeviceDto,
    user: AuthUser,
  ): Promise<DevicePage> {
    const scope = await resolveDeviceScope(this.prisma, user);
    const where: Prisma.DeviceWhereInput = buildDeviceScopeWhere(scope);

    if (query.name) {
      where.name = { contains: query.name };
    }
    if (query.status) {
      where.status = query.status;
    }
    if (query.assetNo) {
      where.assetNo = { contains: query.assetNo };
    }
    if (query.machineRoom) {
      where.machineRoom = { contains: query.machineRoom };
    }
    if (query.project) {
      where.project = { contains: query.project };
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
    return this.handleWrite(() =>
      this.prisma.device.create({
        data: {
          name: input.name.trim(),
          model: input.model.trim(),
          status: input.status,
          ...pickDeviceTextFields(input),
        },
      }),
    );
  }

  async update(id: string, input: UpdateDeviceDto): Promise<Device> {
    await this.findById(id);

    const data: Prisma.DeviceUpdateInput = {};
    if (input.name !== undefined) {
      data.name = input.name.trim();
    }
    if (input.model !== undefined) {
      data.model = input.model.trim();
    }
    if (input.status !== undefined) {
      data.status = input.status;
    }
    Object.assign(data, pickDeviceTextFields(input));

    return this.handleWrite(() =>
      this.prisma.device.update({
        where: { id },
        data,
      }),
    );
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

  private async handleWrite<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new HttpException(
          {
            code: 40001,
            message: '资产编号已存在',
            data: null,
            traceId: crypto.randomUUID(),
          },
          HttpStatus.BAD_REQUEST,
        );
      }
      throw error;
    }
  }
}
