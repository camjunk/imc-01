import { Controller, Get, Query } from '@nestjs/common';
import type { AuditLog } from '@prisma/client';
import { successResult, type Result } from '../common/result.js';
import { AuditService } from './audit.service.js';
import { QueryAuditLogDto } from './query-audit-log.dto.js';

@Controller('audit-logs')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  async findAll(
    @Query() query: QueryAuditLogDto,
  ): Promise<Result<{ list: AuditLog[]; total: number }>> {
    return successResult(await this.auditService.findPage(query));
  }
}
