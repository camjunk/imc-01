import { IsIn, IsString } from 'class-validator';
import { DEVICE_STATUSES, type DeviceStatus } from './create-device.dto.js';

export class UpdateDeviceStatusDto {
  @IsString()
  @IsIn(DEVICE_STATUSES)
  status: DeviceStatus;
}
