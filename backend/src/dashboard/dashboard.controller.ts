import { Controller, Get } from '@nestjs/common';
import { successResult, type Result } from '../common/result.js';
import {
  DashboardService,
  type DashboardStats,
} from './dashboard.service.js';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('stats')
  async getStats(): Promise<Result<DashboardStats>> {
    return successResult(await this.dashboardService.getStats());
  }
}
