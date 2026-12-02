import type { ConfigService } from '@nestjs/config';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StorageService } from './storage.service.js';

describe('StorageService', () => {
  const client = {
    bucketExists: vi.fn(),
    makeBucket: vi.fn(),
    setBucketPolicy: vi.fn(),
    putObject: vi.fn(),
  };
  let service: StorageService;

  beforeEach(() => {
    vi.clearAllMocks();
    client.bucketExists.mockResolvedValue(true);
    client.makeBucket.mockResolvedValue(undefined);
    client.setBucketPolicy.mockResolvedValue(undefined);
    client.putObject.mockResolvedValue(undefined);

    const values: Record<string, string> = {
      MINIO_ENDPOINT: '127.0.0.1',
      MINIO_PORT: '9000',
      MINIO_USE_SSL: 'false',
      MINIO_ACCESS_KEY: 'test-access',
      MINIO_SECRET_KEY: 'test-secret',
      MINIO_BUCKET: 'imc-assets',
      MINIO_PUBLIC_URL: 'http://127.0.0.1:9000/',
    };
    const configService = {
      getOrThrow: vi.fn((key: string) => values[key]),
      get: vi.fn((key: string, fallback: string) => values[key] ?? fallback),
    } as unknown as ConfigService;

    service = new StorageService(configService);
    (service as unknown as { client: typeof client }).client = client;
  });

  it('creates a missing bucket and applies a public read policy', async () => {
    client.bucketExists.mockResolvedValue(false);

    await service.onModuleInit();

    expect(client.makeBucket).toHaveBeenCalledWith('imc-assets');
    expect(client.setBucketPolicy).toHaveBeenCalledWith(
      'imc-assets',
      expect.stringContaining('"s3:GetObject"'),
    );
  });

  it('does not recreate an existing bucket', async () => {
    await service.onModuleInit();

    expect(client.makeBucket).not.toHaveBeenCalled();
    expect(client.setBucketPolicy).toHaveBeenCalledOnce();
  });

  it('uploads a device image and returns its public URL', async () => {
    const file = {
      mimetype: 'image/png',
      size: 4,
      buffer: Buffer.from('data'),
    } as Express.Multer.File;

    const result = await service.uploadDeviceImage('device-1', file);

    expect(result.objectName).toMatch(/^devices\/device-1\/[0-9a-f-]+\.png$/);
    expect(result.imageUrl).toBe(
      `http://127.0.0.1:9000/imc-assets/${result.objectName}`,
    );
    expect(client.putObject).toHaveBeenCalledWith(
      'imc-assets',
      result.objectName,
      file.buffer,
      file.size,
      { 'Content-Type': 'image/png' },
    );
  });
});
