import { Controller, Get, Header, Query } from '@nestjs/common';
import { ReportsService } from './reports.service.js';

@Controller()
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('dashboard')
  dashboard() {
    return this.reports.dashboard();
  }

  @Get('reports')
  accumulated(@Query('from') from?: string, @Query('to') to?: string) {
    return this.reports.accumulated(from, to);
  }

  @Get('reports/csv')
  @Header('Content-Type', 'text/csv')
  @Header('Content-Disposition', 'attachment; filename="fee-report.csv"')
  csv(@Query('from') from?: string, @Query('to') to?: string) {
    return this.reports.csv(from, to);
  }
}
