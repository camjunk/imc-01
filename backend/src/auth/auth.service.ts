import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service.js';
import type { LoginDto } from './login.dto.js';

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
}
