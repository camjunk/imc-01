import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { DeviceController } from './device.controller.js';
import { DeviceService } from './device.service.js';
import { StorageModule } from '../storage/storage.module.js';

@Module({
  imports: [AuthModule, StorageModule],
  controllers: [DeviceController],
  providers: [DeviceService],
})
export class DeviceModule {}
