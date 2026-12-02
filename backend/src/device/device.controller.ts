import { Controller, Get } from '@nestjs/common';
import { successResult, type Result } from '../common/result.js';
import { DeviceService } from './device.service.js';
import type { Device } from '@prisma/client';

@Controller('devices')
export class DeviceController {
  constructor(private readonly deviceService: DeviceService) {}

  @Get()
  async findAll(): Promise<Result<Device[]>> {
    const devices = await this.deviceService.findAll();
    return successResult(devices);
  }
}
