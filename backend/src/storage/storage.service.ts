import { Injectable, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { Client } from 'minio';

export interface UploadedImage {
  imageUrl: string;
  objectName: string;
}

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly client: Client;
  private readonly bucket: string;
  private readonly publicUrl: string;

  constructor(private readonly configService: ConfigService) {
    this.client = new Client({
      endPoint: this.configService.getOrThrow<string>('MINIO_ENDPOINT'),
      port: Number(this.configService.getOrThrow<string>('MINIO_PORT')),
      useSSL: this.configService.get('MINIO_USE_SSL', 'false') === 'true',
      accessKey: this.configService.getOrThrow<string>('MINIO_ACCESS_KEY'),
      secretKey: this.configService.getOrThrow<string>('MINIO_SECRET_KEY'),
    });
    this.bucket = this.configService.get('MINIO_BUCKET', 'imc-assets');
    this.publicUrl = this.configService
      .getOrThrow<string>('MINIO_PUBLIC_URL')
      .replace(/\/+$/, '');
  }

  async onModuleInit(): Promise<void> {
    const bucketExists = await this.client.bucketExists(this.bucket);
    if (!bucketExists) {
      await this.client.makeBucket(this.bucket);
    }

    await this.client.setBucketPolicy(
      this.bucket,
      JSON.stringify({
        Version: '2012-10-17',
        Statement: [
          {
            Effect: 'Allow',
            Principal: { AWS: ['*'] },
            Action: ['s3:GetObject'],
            Resource: [`arn:aws:s3:::${this.bucket}/*`],
          },
        ],
      }),
    );
  }

  async uploadDeviceImage(
    deviceId: string,
    file: Express.Multer.File,
  ): Promise<UploadedImage> {
    const extension = this.getExtension(file.mimetype);
    const objectName = `devices/${deviceId}/${randomUUID()}.${extension}`;

    await this.client.putObject(
      this.bucket,
      objectName,
      file.buffer,
      file.size,
      { 'Content-Type': file.mimetype },
    );

    const encodedObjectName = objectName
      .split('/')
      .map((segment) => encodeURIComponent(segment))
      .join('/');

    return {
      objectName,
      imageUrl: `${this.publicUrl}/${this.bucket}/${encodedObjectName}`,
    };
  }

  private getExtension(mimeType: string): string {
    const extensions: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/gif': 'gif',
    };

    return extensions[mimeType] ?? 'img';
  }
}
