import { Transform } from 'class-transformer';
import {
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export type DeviceStatus = 'ACTIVE' | 'MAINTENANCE' | 'OFFLINE';

export const DEVICE_STATUSES: DeviceStatus[] = [
  'ACTIVE',
  'MAINTENANCE',
  'OFFLINE',
];

const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class CreateDeviceDto {
  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;

  @Transform(trimString)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  model: string;

  @IsIn(DEVICE_STATUSES)
  status: DeviceStatus;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(64)
  assetNo?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(128)
  serialNo?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(64)
  category?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(64)
  machineRoom?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(64)
  cabinet?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(32)
  uPosition?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(128)
  project?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(64)
  contractNo?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(128)
  supplier?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(64)
  owner?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(1000)
  remark?: string;
}
