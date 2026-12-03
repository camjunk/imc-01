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
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { successResult, type Result } from '../common/result.js';
import { Public } from '../auth/public.decorator.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthUser } from '../auth/auth.types.js';
import { DeviceService } from './device.service.js';
import type { Device } from '@prisma/client';
import { CreateDeviceDto, DEVICE_STATUSES } from './create-device.dto.js';
import { DEVICE_MUTABLE_FIELDS } from './device-fields.js';
import { QueryDeviceDto } from './query-device.dto.js';
import { UpdateDeviceDto } from './update-device.dto.js';
import { UpdateDeviceStatusDto } from './update-device-status.dto.js';
import { Audit } from '../audit/audit.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { StorageService } from '../storage/storage.service.js';

const IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;

@Controller('devices')
export class DeviceController {
  constructor(
    private readonly deviceService: DeviceService,
    private readonly storageService: StorageService,
  ) {}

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
    @CurrentUser() user: AuthUser,
  ): Promise<Result<{ list: Device[]; total: number }>> {
    const page = await this.deviceService.findPage(query, user);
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

    const device = await this.deviceService.create(input);
    return successResult(device);
  }

  @Post(':id/image')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Audit('UPDATE_IMAGE')
  @UseInterceptors(FileInterceptor('file'))
  async uploadImage(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<Result<Device>> {
    if (!file) {
      throw new HttpException(
        {
          code: 40001,
          message: '请选择要上传的图片',
          data: null,
          traceId: crypto.randomUUID(),
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    if (!IMAGE_MIME_TYPES.has(file.mimetype)) {
      throw new HttpException(
        {
          code: 40001,
          message: '仅支持 JPG、PNG、WebP 或 GIF 图片',
          data: null,
          traceId: crypto.randomUUID(),
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    if (file.size > MAX_IMAGE_SIZE) {
      throw new HttpException(
        {
          code: 40001,
          message: '图片大小不能超过 2MB',
          data: null,
          traceId: crypto.randomUUID(),
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    await this.deviceService.findById(id);
    const { imageUrl } = await this.storageService.uploadDeviceImage(id, file);
    return successResult(await this.deviceService.updateImageUrl(id, imageUrl));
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
      !DEVICE_MUTABLE_FIELDS.some((field) => input[field] !== undefined)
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
