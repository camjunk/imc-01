import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';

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

  beforeAll(async () => {
    password = await bcrypt.hash('123456', 4);
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        $connect: vi.fn(),
        $disconnect: vi.fn(),
        user: {
          findUnique: vi.fn().mockResolvedValue({
            id: 'admin-id',
            username: 'admin',
            password,
            role: 'ADMIN',
          }),
        },
        device: {
          findUnique: vi.fn().mockImplementation(({ where }) =>
            Promise.resolve(where.id === device.id ? device : null),
          ),
        },
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    await app.init();
  });

  it('requires a token for protected endpoints', async () => {
    await request(app.getHttpServer())
      .get('/api/v1')
      .expect(401);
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

    await request(app.getHttpServer())
      .get('/api/v1')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200)
      .expect('Hello World!');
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

  afterAll(async () => {
    await app.close();
  });
});
