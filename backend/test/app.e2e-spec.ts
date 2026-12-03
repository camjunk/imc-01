import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from './../src/app.module.js';
import { createValidationPipe } from './../src/common/validation-pipe.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { StorageService } from './../src/storage/storage.service.js';

process.env.JWT_SECRET = 'e2e-test-secret';

describe('Authentication (e2e)', () => {
  let app: INestApplication<App>;
  let password: string;
  const device = {
    id: 'device-1',
    name: '核心交换机',
    model: 'S5700',
    status: 'ACTIVE',
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const deletedDeviceIds = new Set<string>();
  const auditLogs: Array<Record<string, unknown>> = [];
  const userStore = new Map<string, Record<string, unknown>>();
  const uploadDeviceImage = vi.fn().mockResolvedValue({
    objectName: 'devices/device-1/upload.png',
    imageUrl: 'http://127.0.0.1:9000/imc-assets/devices/device-1/upload.png',
  });

  beforeAll(async () => {
    password = await bcrypt.hash('123456', 4);
    userStore.set('admin-id', {
      id: 'admin-id',
      username: 'admin',
      password,
      role: 'ADMIN',
      machineRooms: null,
      projects: null,
    });
    userStore.set('user-id', {
      id: 'user-id',
      username: 'user',
      password,
      role: 'USER',
      machineRooms: null,
      projects: null,
    });
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        $connect: vi.fn(),
        $disconnect: vi.fn(),
        $queryRaw: vi.fn().mockResolvedValue([{ result: 1 }]),
        user: {
          findUnique: vi.fn().mockImplementation(({ where }) => {
            if (where.id) {
              return Promise.resolve(userStore.get(where.id) ?? null);
            }
            if (where.username) {
              return Promise.resolve(
                [...userStore.values()].find(
                  (user) => user.username === where.username,
                ) ?? null,
              );
            }
            return Promise.resolve(null);
          }),
          findMany: vi.fn().mockImplementation(({ where, skip, take }) => {
            let rows = [...userStore.values()];
            const usernameFilter = (where?.username as {
              contains?: string;
            } | undefined)?.contains;
            if (usernameFilter) {
              rows = rows.filter((user) =>
                String(user.username).includes(usernameFilter),
              );
            }
            if (where?.role) {
              rows = rows.filter((user) => user.role === where.role);
            }
            rows.sort((a, b) =>
              String(a.username).localeCompare(String(b.username)),
            );
            return Promise.resolve(rows.slice(skip ?? 0, (skip ?? 0) + (take ?? 50)));
          }),
          count: vi.fn().mockImplementation(({ where } = {}) => {
            const rows = [...userStore.values()];
            if (where?.role) {
              return Promise.resolve(
                rows.filter((user) => user.role === where.role).length,
              );
            }
            return Promise.resolve(rows.length);
          }),
          create: vi.fn().mockImplementation(({ data }) => {
            if (
              [...userStore.values()].some(
                (user) => user.username === data.username,
              )
            ) {
              return Promise.reject(
                Object.assign(new Error('unique'), { code: 'P2002' }),
              );
            }
            const user = {
              id: `created-user-${userStore.size + 1}`,
              machineRooms: null,
              projects: null,
              ...data,
            };
            userStore.set(user.id, user);
            return Promise.resolve(user);
          }),
          update: vi.fn().mockImplementation(({ where, data }) => {
            const user = userStore.get(where.id);
            if (!user) {
              return Promise.reject(new Error('record not found'));
            }
            Object.assign(user, data);
            return Promise.resolve(user);
          }),
          delete: vi.fn().mockImplementation(({ where }) => {
            const user = userStore.get(where.id);
            userStore.delete(where.id);
            return Promise.resolve(user ?? { id: where.id });
          }),
        },
        device: {
          create: vi.fn().mockImplementation(({ data }) =>
            Promise.resolve({
              id: 'created-device-1',
              ...data,
              createdAt: new Date(),
              updatedAt: new Date(),
            }),
          ),
          findUnique: vi
            .fn()
            .mockImplementation(({ where }) =>
              Promise.resolve(
                where.id === device.id && !deletedDeviceIds.has(where.id)
                  ? device
                  : null,
              ),
            ),
          update: vi.fn().mockImplementation(({ data }) =>
            Promise.resolve({
              ...device,
              ...data,
              updatedAt: new Date(),
            }),
          ),
          delete: vi.fn().mockImplementation(({ where }) => {
            deletedDeviceIds.add(where.id);
            return Promise.resolve({ id: where.id });
          }),
          findMany: vi.fn().mockResolvedValue([device]),
          count: vi.fn().mockResolvedValue(4),
          groupBy: vi.fn().mockResolvedValue([
            { status: 'ACTIVE', _count: { _all: 2 } },
            { status: 'MAINTENANCE', _count: { _all: 1 } },
            { status: 'OFFLINE', _count: { _all: 1 } },
          ]),
        },
        auditLog: {
          create: vi.fn().mockImplementation(({ data }) => {
            const log = {
              id: `audit-${auditLogs.length + 1}`,
              ...data,
              createdAt: new Date(),
            };
            auditLogs.push(log);
            return Promise.resolve(log);
          }),
          findMany: vi
            .fn()
            .mockImplementation(() =>
              Promise.resolve([...auditLogs].reverse()),
            ),
          count: vi
            .fn()
            .mockImplementation(() => Promise.resolve(auditLogs.length)),
        },
        $transaction: vi
          .fn()
          .mockImplementation((queries) => Promise.all(queries)),
      })
      .overrideProvider(StorageService)
      .useValue({ uploadDeviceImage })
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(createValidationPipe());
    await app.init();
  });

  it('requires a token for protected endpoints', async () => {
    await request(app.getHttpServer()).get('/api/v1').expect(401);
  });

  it('exposes the health check without a token', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200);

    expect(response.body).toMatchObject({
      code: 0,
      data: { status: 'ok', database: 'connected' },
    });
  });

  it('rejects invalid credentials', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: 'admin', password: 'wrong' })
      .expect(401);

    expect(response.body).toMatchObject({
      code: 40101,
      message: '账号或密码错误',
    });
  });

  it('allows access with a token issued by the public login endpoint', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: 'admin', password: '123456' })
      .expect(201);

    const accessToken = loginResponse.body.data.accessToken as string;
    expect(accessToken).toBeTruthy();
    expect(loginResponse.body.data.role).toBe('ADMIN');

    await request(app.getHttpServer())
      .get('/api/v1')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200)
      .expect('Hello World!');
  });

  it('validates extended device fields through the DTO', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: 'admin', password: '123456' })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post('/api/v1/devices')
      .set(
        'Authorization',
        `Bearer ${loginResponse.body.data.accessToken as string}`,
      )
      .send({
        name: '字段校验设备',
        model: 'DTO',
        status: 'ACTIVE',
        assetNo: 'A'.repeat(65),
      })
      .expect(400);

    expect(response.body).toMatchObject({ code: 40001 });
  });

  it('allows USER reads but forbids device mutations', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: 'user', password: '123456' })
      .expect(201);
    const authorization = `Bearer ${loginResponse.body.data.accessToken as string}`;

    expect(loginResponse.body.data.role).toBe('USER');

    await request(app.getHttpServer())
      .post('/api/v1/devices')
      .set('Authorization', authorization)
      .send({
        name: '普通用户设备',
        model: 'USER',
        status: 'ACTIVE',
      })
      .expect(403);

    await request(app.getHttpServer())
      .post(`/api/v1/devices/${device.id}/image`)
      .set('Authorization', authorization)
      .attach('file', Buffer.from('not-a-real-image'), 'forbidden-device.png')
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/api/v1/devices/${device.id}`)
      .set('Authorization', authorization)
      .send({ name: '越权更新' })
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/api/v1/devices/${device.id}/status`)
      .set('Authorization', authorization)
      .send({ status: 'OFFLINE' })
      .expect(403);

    await request(app.getHttpServer())
      .delete(`/api/v1/devices/${device.id}`)
      .set('Authorization', authorization)
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/v1/devices?page=1&pageSize=10')
      .set('Authorization', authorization)
      .expect(200);

    await request(app.getHttpServer())
      .get(`/api/v1/devices/${device.id}/qrcode`)
      .set('Authorization', authorization)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/dashboard/stats')
      .set('Authorization', authorization)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/audit-logs?page=1&pageSize=20')
      .set('Authorization', authorization)
      .expect(403);
  });

  it('allows public access to a device detail', async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/v1/devices/${device.id}`)
      .expect(200);

    expect(response.body).toMatchObject({
      code: 0,
      data: {
        id: device.id,
        name: device.name,
      },
    });
  });

  it('returns 404 for an unknown public device detail', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/devices/missing')
      .expect(404);

    expect(response.body).toMatchObject({
      code: 40401,
      message: '设备不存在',
    });
  });

  it('protects QR generation and returns a PNG Data URI to authenticated users', async () => {
    await request(app.getHttpServer())
      .get(`/api/v1/devices/${device.id}/qrcode`)
      .expect(401);

    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: 'admin', password: '123456' })
      .expect(201);

    const response = await request(app.getHttpServer())
      .get(`/api/v1/devices/${device.id}/qrcode`)
      .set(
        'Authorization',
        `Bearer ${loginResponse.body.data.accessToken as string}`,
      )
      .expect(200);

    expect(response.body.data).toMatch(/^data:image\/png;base64,/);
  });

  it('requires authentication to update a device', async () => {
    await request(app.getHttpServer())
      .patch(`/api/v1/devices/${device.id}`)
      .send({ name: '新名称' })
      .expect(401);
  });

  it('protects and returns dashboard device stats', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/dashboard/stats')
      .expect(401);

    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: 'admin', password: '123456' })
      .expect(201);
    const response = await request(app.getHttpServer())
      .get('/api/v1/dashboard/stats')
      .set(
        'Authorization',
        `Bearer ${loginResponse.body.data.accessToken as string}`,
      )
      .expect(200);

    expect(response.body).toMatchObject({
      code: 0,
      data: {
        total: 4,
        active: 2,
        maintenance: 1,
        offline: 1,
      },
    });
  });

  it('validates and updates an authenticated device', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: 'admin', password: '123456' })
      .expect(201);
    const authorization = `Bearer ${loginResponse.body.data.accessToken as string}`;

    await request(app.getHttpServer())
      .post(`/api/v1/devices/${device.id}/image`)
      .set('Authorization', authorization)
      .expect(400);

    await request(app.getHttpServer())
      .patch(`/api/v1/devices/${device.id}`)
      .set('Authorization', authorization)
      .send({})
      .expect(400);

    await request(app.getHttpServer())
      .patch(`/api/v1/devices/${device.id}`)
      .set('Authorization', authorization)
      .send({ status: 'INVALID' })
      .expect(400);

    const missingResponse = await request(app.getHttpServer())
      .patch('/api/v1/devices/missing')
      .set('Authorization', authorization)
      .send({ name: '不存在的设备' })
      .expect(404);

    expect(missingResponse.body).toMatchObject({
      code: 40401,
      message: '设备不存在',
    });

    const response = await request(app.getHttpServer())
      .patch(`/api/v1/devices/${device.id}`)
      .set('Authorization', authorization)
      .send({ name: '  汇聚交换机  ', status: 'MAINTENANCE' })
      .expect(200);

    expect(response.body).toMatchObject({
      code: 0,
      data: {
        id: device.id,
        name: '汇聚交换机',
        status: 'MAINTENANCE',
      },
    });
  });

  it('requires authentication for status updates and deletion', async () => {
    await request(app.getHttpServer())
      .patch(`/api/v1/devices/${device.id}/status`)
      .send({ status: 'ACTIVE' })
      .expect(401);

    await request(app.getHttpServer())
      .delete(`/api/v1/devices/${device.id}`)
      .expect(401);
  });

  it('allows an ADMIN to upload a device image', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: 'admin', password: '123456' })
      .expect(201);

    const authorization = `Bearer ${loginResponse.body.data.accessToken as string}`;

    await request(app.getHttpServer())
      .post(`/api/v1/devices/${device.id}/image`)
      .set('Authorization', authorization)
      .attach('file', Buffer.from('not-an-image'), {
        filename: 'device.txt',
        contentType: 'text/plain',
      })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/v1/devices/${device.id}/image`)
      .set('Authorization', authorization)
      .attach('file', Buffer.alloc(2 * 1024 * 1024 + 1), {
        filename: 'large.png',
        contentType: 'image/png',
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/devices/missing/image')
      .set('Authorization', authorization)
      .attach('file', Buffer.from('valid-image-content'), {
        filename: 'missing.png',
        contentType: 'image/png',
      })
      .expect(404);

    const response = await request(app.getHttpServer())
      .post(`/api/v1/devices/${device.id}/image`)
      .set('Authorization', authorization)
      .attach('file', Buffer.from('valid-image-content'), {
        filename: 'device.png',
        contentType: 'image/png',
      })
      .expect(201);

    expect(uploadDeviceImage).toHaveBeenCalledOnce();
    expect(response.body.data).toMatchObject({
      id: device.id,
      imageUrl: 'http://127.0.0.1:9000/imc-assets/devices/device-1/upload.png',
    });
  });

  it('validates status transitions and physically deletes a device', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: 'admin', password: '123456' })
      .expect(201);
    const authorization = `Bearer ${loginResponse.body.data.accessToken as string}`;

    await request(app.getHttpServer())
      .patch(`/api/v1/devices/${device.id}/status`)
      .set('Authorization', authorization)
      .send({})
      .expect(400);

    await request(app.getHttpServer())
      .patch(`/api/v1/devices/${device.id}/status`)
      .set('Authorization', authorization)
      .send({ status: 'INVALID' })
      .expect(400);

    const statusResponse = await request(app.getHttpServer())
      .patch(`/api/v1/devices/${device.id}/status`)
      .set('Authorization', authorization)
      .send({ status: 'OFFLINE' })
      .expect(200);

    expect(statusResponse.body.data).toMatchObject({
      id: device.id,
      status: 'OFFLINE',
    });

    const deleteResponse = await request(app.getHttpServer())
      .delete(`/api/v1/devices/${device.id}`)
      .set('Authorization', authorization)
      .expect(200);

    expect(deleteResponse.body).toMatchObject({
      code: 0,
      data: { id: device.id },
    });

    await request(app.getHttpServer())
      .get(`/api/v1/devices/${device.id}`)
      .expect(404);
  });

  it('records successful device mutations and protects audit queries', async () => {
    await request(app.getHttpServer()).get('/api/v1/audit-logs').expect(401);

    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: 'admin', password: '123456' })
      .expect(201);
    await request(app.getHttpServer())
      .post('/api/v1/devices')
      .set(
        'Authorization',
        `Bearer ${loginResponse.body.data.accessToken as string}`,
      )
      .send({
        name: '审计测试设备',
        model: 'AUDIT',
        status: 'ACTIVE',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .get('/api/v1/audit-logs?page=1&pageSize=20')
      .set(
        'Authorization',
        `Bearer ${loginResponse.body.data.accessToken as string}`,
      )
      .expect(200);

    expect(response.body.data.list).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          action: 'CREATE',
          username: 'admin',
          targetId: 'created-device-1',
        }),
        expect.objectContaining({
          action: 'UPDATE',
          username: 'admin',
          targetId: device.id,
        }),
        expect.objectContaining({
          action: 'CHANGE_STATUS',
          username: 'admin',
          targetId: device.id,
        }),
        expect.objectContaining({
          action: 'DELETE',
          username: 'admin',
          targetId: device.id,
        }),
      ]),
    );
    const updateLog = response.body.data.list.find(
      (log: { action: string }) => log.action === 'UPDATE',
    );
    expect(() => JSON.parse(updateLog.details as string)).not.toThrow();
  });

  it('manages users and audit entries through the ADMIN API', async () => {
    const userLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: 'user', password: '123456' })
      .expect(201);

    await request(app.getHttpServer())
      .get('/api/v1/users')
      .set(
        'Authorization',
        `Bearer ${userLogin.body.data.accessToken as string}`,
      )
      .expect(403);

    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: 'admin', password: '123456' })
      .expect(201);
    const adminAuth = `Bearer ${adminLogin.body.data.accessToken as string}`;

    const createResponse = await request(app.getHttpServer())
      .post('/api/v1/users')
      .set('Authorization', adminAuth)
      .send({
        username: 'ops',
        password: 'ops-pass-1',
        role: 'USER',
        machineRooms: 'A机房,B机房',
        projects: 'P1',
      })
      .expect(201);

    const createdId = createResponse.body.data.id as string;
    expect(createResponse.body.data).toMatchObject({
      username: 'ops',
      role: 'USER',
      machineRooms: 'A机房,B机房',
      projects: 'P1',
    });
    expect(createResponse.body.data.password).toBeUndefined();

    await request(app.getHttpServer())
      .post('/api/v1/users')
      .set('Authorization', adminAuth)
      .send({ username: 'ops', password: 'ops-pass-1', role: 'USER' })
      .expect(400);

    const listResponse = await request(app.getHttpServer())
      .get('/api/v1/users?page=1&pageSize=10')
      .set('Authorization', adminAuth)
      .expect(200);
    expect(listResponse.body.data.list).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: createdId, username: 'ops' }),
      ]),
    );

    await request(app.getHttpServer())
      .patch(`/api/v1/users/${createdId}`)
      .set('Authorization', adminAuth)
      .send({ machineRooms: 'C机房' })
      .expect(200)
      .expect((response) => {
        expect(response.body.data.machineRooms).toBe('C机房');
      });

    await request(app.getHttpServer())
      .patch(`/api/v1/users/${createdId}/password`)
      .set('Authorization', adminAuth)
      .send({ password: 'new-pass-1' })
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: 'ops', password: 'new-pass-1' })
      .expect(201);

    const auditResponse = await request(app.getHttpServer())
      .get('/api/v1/audit-logs?page=1&pageSize=50')
      .set('Authorization', adminAuth)
      .expect(200);
    expect(auditResponse.body.data.list).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          action: 'CREATE',
          username: 'admin',
          targetId: createdId,
        }),
        expect.objectContaining({
          action: 'UPDATE',
          username: 'admin',
          targetId: createdId,
        }),
        expect.objectContaining({
          action: 'RESET_PASSWORD',
          username: 'admin',
          targetId: createdId,
        }),
      ]),
    );

    await request(app.getHttpServer())
      .delete(`/api/v1/users/${createdId}`)
      .set('Authorization', adminAuth)
      .expect(200);

    await request(app.getHttpServer())
      .delete('/api/v1/users/admin-id')
      .set('Authorization', adminAuth)
      .expect(400);
  });

  afterAll(async () => {
    await app.close();
  });
});
