import { Transform } from 'class-transformer';
import {
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export type UserRoleValue = 'ADMIN' | 'USER';

export const USER_ROLES: UserRoleValue[] = ['ADMIN', 'USER'];

const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class CreateUserDto {
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  username: string;

  // 明文密码，不做 trim（空格可能是密码的一部分）
  @IsString()
  @MinLength(6)
  @MaxLength(64)
  password: string;

  @IsIn(USER_ROLES)
  role: UserRoleValue;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(1000)
  machineRooms?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(1000)
  projects?: string;
}
