import { Controller, Get, HttpException, HttpStatus } from '@nestjs/common';
import { Public } from '../auth/public.decorator.js';
import { successResult, type Result } from '../common/result.js';
import { PrismaService } from '../prisma/prisma.service.js';

interface HealthData {
  status: 'ok';
  database: 'connected';
}

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  async getHealth(): Promise<Result<HealthData>> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return successResult({
        status: 'ok',
        database: 'connected',
      });
    } catch {
      throw new HttpException(
        {
          code: 50000,
          message: 'Database connection failed',
          data: null,
          traceId: crypto.randomUUID(),
        },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }
}
