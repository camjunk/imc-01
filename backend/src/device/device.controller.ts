import {
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { successResult, type Result } from '../common/result.js';
import { Public } from '../auth/public.decorator.js';
import { DeviceService } from './device.service.js';
import type { Device } from '@prisma/client';
import { DEVICE_STATUSES, type CreateDeviceDto } from './create-device.dto.js';
import { QueryDeviceDto } from './query-device.dto.js';
import { UpdateDeviceDto } from './update-device.dto.js';
import { UpdateDeviceStatusDto } from './update-device-status.dto.js';
import { Audit } from '../audit/audit.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';

@Controller('devices')
export class DeviceController {
  constructor(private readonly deviceService: DeviceService) {}

  @Public()
  @Get(':id')
  async findOne(@Param('id') id: string): Promise<Result<Device>> {
    return successResult(await this.deviceService.findById(id));
  }

  @Get(':id/qrcode')
  async getQrCode(@Param('id') id: string): Promise<Result<string>> {
    return successResult(await this.deviceService.generateQrCode(id));
  }

  @Get()
  async findAll(
    @Query() query: QueryDeviceDto,
  ): Promise<Result<{ list: Device[]; total: number }>> {
    const page = await this.deviceService.findPage(query);
    return successResult(page);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Audit('CREATE')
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

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Audit('UPDATE')
  async update(
    @Param('id') id: string,
    @Body() input: UpdateDeviceDto,
  ): Promise<Result<Device>> {
    if (
      input.name === undefined &&
      input.model === undefined &&
      input.status === undefined
    ) {
      throw new HttpException(
        {
          code: 40001,
          message: '至少提供一个要更新的设备字段',
          data: null,
          traceId: crypto.randomUUID(),
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    return successResult(await this.deviceService.update(id, input));
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Audit('CHANGE_STATUS')
  async updateStatus(
    @Param('id') id: string,
    @Body() input: UpdateDeviceStatusDto,
  ): Promise<Result<Device>> {
    return successResult(
      await this.deviceService.updateStatus(id, input.status),
    );
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Audit('DELETE')
  async remove(@Param('id') id: string): Promise<Result<{ id: string }>> {
    return successResult(await this.deviceService.remove(id), '设备删除成功');
  }
}
