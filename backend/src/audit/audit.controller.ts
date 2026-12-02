import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import type { AuditLog } from '@prisma/client';
import { successResult, type Result } from '../common/result.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { AuditService } from './audit.service.js';
import { QueryAuditLogDto } from './query-audit-log.dto.js';

@Controller('audit-logs')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  async findAll(
    @Query() query: QueryAuditLogDto,
  ): Promise<Result<{ list: AuditLog[]; total: number }>> {
    return successResult(await this.auditService.findPage(query));
  }
}
