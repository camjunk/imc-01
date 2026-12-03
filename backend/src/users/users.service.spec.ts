import { describe, expect, it, vi } from 'vitest';
import { HttpStatus } from '@nestjs/common';
import bcrypt from 'bcrypt';
import { UsersService } from './users.service.js';

type AnyFn = { (...args: unknown[]): unknown };

function makePrisma(overrides: Record<string, AnyFn> = {}) {
  const findMany = vi.fn().mockResolvedValue([]);
  const count = vi.fn().mockResolvedValue(0);
  const findUnique = vi.fn().mockResolvedValue(null);
  const create = vi.fn();
  const update = vi.fn();
  const remove = vi.fn();
  const user = {
    findMany,
    count,
    findUnique,
    create,
    update,
    delete: remove,
  };
  const $transaction = vi.fn(async (ops: unknown[]) => Promise.all(ops as Promise<unknown>[]));
  return {
    prisma: { user, $transaction, ...overrides },
    findMany,
    count,
    findUnique,
    create,
    update,
    remove,
  };
}

function adminUser(id = 'me-1') {
  return {
    id,
    username: 'admin',
    role: 'ADMIN' as const,
    machineRooms: null,
    projects: null,
  };
}

describe('UsersService', () => {
  it('findPage returns sanitized rows and total with filters', async () => {
    const row = {
      id: 'user-1',
      username: 'zhang',
      role: 'USER',
      machineRooms: '机房A',
      projects: '项目B',
      password: 'hash',
    };
    const { prisma, findMany, count } = makePrisma();
    findMany.mockResolvedValue([row]);
    count.mockResolvedValue(1);
    const service = new UsersService(prisma as never);

    const page = await service.findPage({
      page: 1,
      pageSize: 10,
      username: 'zhang',
      role: 'USER',
    });

    expect(findMany).toHaveBeenCalledWith({
      where: { username: { contains: 'zhang' }, role: 'USER' },
      skip: 0,
      take: 10,
      orderBy: { username: 'asc' },
    });
    expect(page.total).toBe(1);
    expect(page.list).toEqual([
      {
        id: 'user-1',
        username: 'zhang',
        role: 'USER',
        machineRooms: '机房A',
        projects: '项目B',
      },
    ]);
  });

  it('findById returns the sanitized user', async () => {
    const { prisma, findUnique } = makePrisma();
    findUnique.mockResolvedValue(adminUser('user-1'));
    const service = new UsersService(prisma as never);

    await expect(service.findById('user-1')).resolves.toEqual(adminUser('user-1'));
    expect(findUnique).toHaveBeenCalledWith({ where: { id: 'user-1' } });
  });

  it('findById returns 404 when missing', async () => {
    const { prisma } = makePrisma();
    const service = new UsersService(prisma as never);

    await expect(service.findById('missing')).rejects.toMatchObject({
      response: { code: 40401 },
      status: HttpStatus.NOT_FOUND,
    });
  });

  it('create hashes the password and sanitizes the result', async () => {
    const { prisma, create } = makePrisma();
    create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      id: 'user-2',
      username: data.username,
      role: data.role,
      machineRooms: data.machineRooms,
      projects: data.projects,
      password: data.password,
    }));
    const service = new UsersService(prisma as never);

    const user = await service.create({
      username: 'li',
      password: 'secret-1',
      role: 'USER',
      machineRooms: '机房A',
      projects: '项目B',
    });

    const stored = create.mock.calls[0][0].data as Record<string, unknown>;
    expect(stored.password).not.toBe('secret-1');
    expect(await bcrypt.compare('secret-1', stored.password as string)).toBe(true);
    expect(user).not.toHaveProperty('password');
    expect(user).toEqual({
      id: 'user-2',
      username: 'li',
      role: 'USER',
      machineRooms: '机房A',
      projects: '项目B',
    });
  });

  it('create maps P2002 to 40001 用户名已存在', async () => {
    const { prisma, create } = makePrisma();
    create.mockRejectedValue(Object.assign(new Error('Unique constraint failed'), { code: 'P2002' }));
    const service = new UsersService(prisma as never);

    await expect(
      service.create({ username: 'admin', password: 'secret-1', role: 'USER' }),
    ).rejects.toMatchObject({
      response: { code: 40001, message: '用户名已存在' },
      status: HttpStatus.BAD_REQUEST,
    });
  });

  it('update applies provided fields only', async () => {
    const { prisma, findUnique, count, update } = makePrisma();
    findUnique.mockResolvedValue(adminUser('user-1'));
    count.mockResolvedValue(2);
    update.mockResolvedValue({ ...adminUser('user-1'), role: 'USER', machineRooms: '机房A' });
    const service = new UsersService(prisma as never);

    const updated = await service.update(
      'user-1',
      { role: 'USER', machineRooms: '机房A' },
      adminUser('me-1'),
    );

    expect(update).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { role: 'USER', machineRooms: '机房A' },
    });
    expect(updated).toEqual({ ...adminUser('user-1'), role: 'USER', machineRooms: '机房A' });
  });

  it('update rejects changing own role', async () => {
    const { prisma, findUnique, update } = makePrisma();
    findUnique.mockResolvedValue(adminUser('me-1'));
    const service = new UsersService(prisma as never);

    await expect(
      service.update('me-1', { role: 'USER' }, adminUser('me-1')),
    ).rejects.toMatchObject({
      response: { code: 40001, message: '不能修改自己的角色' },
      status: HttpStatus.BAD_REQUEST,
    });
    expect(update).not.toHaveBeenCalled();
  });

  it('update rejects demoting the last ADMIN', async () => {
    const { prisma, findUnique, count, update } = makePrisma();
    findUnique.mockResolvedValue(adminUser('user-1'));
    count.mockResolvedValue(1);
    const service = new UsersService(prisma as never);

    await expect(
      service.update('user-1', { role: 'USER' }, adminUser('me-1')),
    ).rejects.toMatchObject({
      response: { code: 40001, message: '不能变更最后一个管理员的角色' },
      status: HttpStatus.BAD_REQUEST,
    });
    expect(update).not.toHaveBeenCalled();
  });

  it('update allows demoting an ADMIN when another admin remains', async () => {
    const { prisma, findUnique, count, update } = makePrisma();
    findUnique.mockResolvedValue(adminUser('user-1'));
    count.mockResolvedValue(2);
    update.mockResolvedValue({ ...adminUser('user-1'), role: 'USER' });
    const service = new UsersService(prisma as never);

    const updated = await service.update('user-1', { role: 'USER' }, adminUser('me-1'));

    expect(count).toHaveBeenCalledWith({ where: { role: 'ADMIN' } });
    expect(updated.role).toBe('USER');
  });

  it('resetPassword hashes and stores the new password', async () => {
    const { prisma, findUnique, update } = makePrisma();
    findUnique.mockResolvedValue(adminUser('user-1'));
    update.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      ...adminUser('user-1'),
      password: data.password,
    }));
    const service = new UsersService(prisma as never);

    const updated = await service.resetPassword('user-1', 'new-pass');

    const stored = update.mock.calls[0][0].data as Record<string, unknown>;
    expect(await bcrypt.compare('new-pass', stored.password as string)).toBe(true);
    expect(updated).not.toHaveProperty('password');
  });

  it('remove rejects deleting the current account', async () => {
    const { prisma, findUnique, remove } = makePrisma();
    const service = new UsersService(prisma as never);

    await expect(service.remove('me-1', adminUser('me-1'))).rejects.toMatchObject({
      response: { code: 40001, message: '不能删除当前登录账号' },
      status: HttpStatus.BAD_REQUEST,
    });
    expect(findUnique).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it('remove rejects deleting the last ADMIN', async () => {
    const { prisma, findUnique, count, remove } = makePrisma();
    findUnique.mockResolvedValue(adminUser('user-1'));
    count.mockResolvedValue(1);
    const service = new UsersService(prisma as never);

    await expect(service.remove('user-1', adminUser('me-1'))).rejects.toMatchObject({
      response: { code: 40001, message: '不能删除最后一个管理员账号' },
      status: HttpStatus.BAD_REQUEST,
    });
    expect(remove).not.toHaveBeenCalled();
  });

  it('remove deletes and returns { id }', async () => {
    const { prisma, findUnique, count, remove } = makePrisma();
    findUnique.mockResolvedValue(adminUser('user-1'));
    count.mockResolvedValue(2);
    remove.mockResolvedValue({});
    const service = new UsersService(prisma as never);

    await expect(service.remove('user-1', adminUser('me-1'))).resolves.toEqual({
      id: 'user-1',
    });
    expect(remove).toHaveBeenCalledWith({ where: { id: 'user-1' } });
  });
});
