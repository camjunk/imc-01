import { IsString, MaxLength, MinLength } from 'class-validator';

export class ResetUserPasswordDto {
  // 明文密码，不做 trim（空格可能是密码的一部分）
  @IsString()
  @MinLength(6)
  @MaxLength(64)
  password: string;
}
