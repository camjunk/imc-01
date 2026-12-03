import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service.js';
import type { ChangePasswordDto } from './change-password.dto.js';
import type { LoginDto } from './login.dto.js';

const BCRYPT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(
    input: LoginDto,
  ): Promise<{ accessToken: string; role: 'ADMIN' | 'USER' }> {
    const user = await this.prisma.user.findUnique({
      where: { username: input.username },
    });

    if (!user || !(await bcrypt.compare(input.password, user.password))) {
      throw new HttpException(
        {
          code: 40101,
          message: '账号或密码错误',
          data: null,
          traceId: crypto.randomUUID(),
        },
        HttpStatus.UNAUTHORIZED,
      );
    }

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      username: user.username,
      role: user.role,
    });

    return { accessToken, role: user.role };
  }

  /** 自助改密：校验旧密码后更新。返回 { id } 供审计拦截器取 targetId。 */
  async changePassword(
    userId: string,
    input: ChangePasswordDto,
  ): Promise<{ id: string }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !(await bcrypt.compare(input.oldPassword, user.password))) {
      throw new HttpException(
        {
          code: 40101,
          message: '原密码错误',
          data: null,
          traceId: crypto.randomUUID(),
        },
        HttpStatus.UNAUTHORIZED,
      );
    }

    const password = await bcrypt.hash(input.newPassword, BCRYPT_ROUNDS);
    await this.prisma.user.update({
      where: { id: userId },
      data: { password },
    });

    return { id: user.id };
  }
}
