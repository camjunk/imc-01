import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import type { Prisma, UserRole } from '@prisma/client';
import bcrypt from 'bcrypt';
import type { AuthUser } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateUserDto } from './create-user.dto.js';
import type { QueryUserDto } from './query-user.dto.js';
import type { UpdateUserDto } from './update-user.dto.js';

export interface SafeUser {
  id: string;
  username: string;
  role: UserRole;
  machineRooms: string | null;
  projects: string | null;
}

export interface UserPage {
  list: SafeUser[];
  total: number;
}

const BCRYPT_ROUNDS = 10;

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object'
    && error !== null
    && (error as { code?: unknown }).code === 'P2002'
  );
}

function badRequest(message: string): HttpException {
  return new HttpException(
    {
      code: 40001,
      message,
      data: null,
      traceId: crypto.randomUUID(),
    },
    HttpStatus.BAD_REQUEST,
  );
}

function notFound(message: string): HttpException {
  return new HttpException(
    {
      code: 40401,
      message,
      data: null,
      traceId: crypto.randomUUID(),
    },
    HttpStatus.NOT_FOUND,
  );
}

function sanitize(user: {
  id: string;
  username: string;
  role: UserRole;
  machineRooms: string | null;
  projects: string | null;
}): SafeUser {
  return {
    id: user.id,
    username: user.username,
    role: user.role,
    machineRooms: user.machineRooms,
    projects: user.projects,
  };
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findPage(query: QueryUserDto): Promise<UserPage> {
    const where: Prisma.UserWhereInput = {};
    if (query.username) {
      where.username = { contains: query.username };
    }
    if (query.role) {
      where.role = query.role;
    }

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { username: 'asc' },
      }),
      this.prisma.user.count({ where }),
    ]);

    return { list: rows.map(sanitize), total };
  }

  async findById(id: string): Promise<SafeUser> {
    return sanitize(await this.requireUser(id));
  }

  async create(input: CreateUserDto): Promise<SafeUser> {
    const password = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

    try {
      const user = await this.prisma.user.create({
        data: {
          username: input.username,
          password,
          role: input.role,
          machineRooms: input.machineRooms ?? null,
          projects: input.projects ?? null,
        },
      });

      return sanitize(user);
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw badRequest('用户名已存在');
      }
      throw error;
    }
  }

  async update(
    id: string,
    input: UpdateUserDto,
    currentUser: AuthUser,
  ): Promise<SafeUser> {
    const user = await this.requireUser(id);

    if (
      id === currentUser.id
      && input.role !== undefined
      && input.role !== user.role
    ) {
      throw badRequest('不能修改自己的角色');
    }

    if (input.role === 'USER' && user.role === 'ADMIN') {
      const adminCount = await this.prisma.user.count({
        where: { role: 'ADMIN' },
      });
      if (adminCount <= 1) {
        throw badRequest('不能变更最后一个管理员的角色');
      }
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        ...(input.role !== undefined ? { role: input.role } : {}),
        ...(input.machineRooms !== undefined
          ? { machineRooms: input.machineRooms }
          : {}),
        ...(input.projects !== undefined
          ? { projects: input.projects }
          : {}),
      },
    });

    return sanitize(updated);
  }

  async resetPassword(
    id: string,
    password: string,
  ): Promise<SafeUser> {
    await this.requireUser(id);
    const hashed = await bcrypt.hash(password, BCRYPT_ROUNDS);

    const updated = await this.prisma.user.update({
      where: { id },
      data: { password: hashed },
    });

    return sanitize(updated);
  }

  async remove(id: string, currentUser: AuthUser): Promise<{ id: string }> {
    if (id === currentUser.id) {
      throw badRequest('不能删除当前登录账号');
    }

    const user = await this.requireUser(id);
    if (user.role === 'ADMIN') {
      const adminCount = await this.prisma.user.count({
        where: { role: 'ADMIN' },
      });
      if (adminCount <= 1) {
        throw badRequest('不能删除最后一个管理员账号');
      }
    }

    await this.prisma.user.delete({ where: { id } });

    return { id };
  }

  private async requireUser(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw notFound('用户不存在');
    }
    return user;
  }
}
