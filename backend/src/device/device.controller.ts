import { Body, Controller, Get, HttpException, HttpStatus, Post } from '@nestjs/common';
import { successResult, type Result } from '../common/result.js';
import { DeviceService } from './device.service.js';
import type { Device } from '@prisma/client';
import {
  DEVICE_STATUSES,
  type CreateDeviceDto,
} from './create-device.dto.js';

@Controller('devices')
export class DeviceController {
  constructor(private readonly deviceService: DeviceService) {}

  @Get()
  async findAll(): Promise<Result<Device[]>> {
    const devices = await this.deviceService.findAll();
    return successResult(devices);
  }

  @Post()
  async create(@Body() input: CreateDeviceDto): Promise<Result<Device>> {
    const name = input?.name?.trim();
    const model = input?.model?.trim();
    const status = input?.status;

    if (!name || !model) {
      throw new HttpException(
        {
          code: 40001,
          message: '设备名称和型号不能为空',
          data: null,
          traceId: crypto.randomUUID(),
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    if (!DEVICE_STATUSES.includes(status)) {
      throw new HttpException(
        {
          code: 40001,
          message: '设备状态无效',
          data: null,
          traceId: crypto.randomUUID(),
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    const device = await this.deviceService.create({
      name,
      model,
      status,
    });
    return successResult(device);
  }
}
