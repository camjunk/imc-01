import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { DEVICE_STATUSES, type DeviceStatus } from './create-device.dto.js';

const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class QueryDeviceDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize = 10;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsIn(DEVICE_STATUSES)
  status?: DeviceStatus;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(64)
  assetNo?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(64)
  machineRoom?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(128)
  project?: string;
}
