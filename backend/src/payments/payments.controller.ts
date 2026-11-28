import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CurrentUser, type SessionUser } from '../common/auth.js';
import { PaymentsService } from './payments.service.js';
import { CreatePaymentDto, ListPaymentsQuery, VerifyPaymentDto } from './dto.js';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Get()
  async list(@Query() query: ListPaymentsQuery) {
    return { payments: await this.payments.list(query) };
  }

  @Post()
  async create(@Body() dto: CreatePaymentDto, @CurrentUser() user: SessionUser) {
    return this.payments.create(dto, user.sub);
  }

  @Post('verify')
  async verify(@Body() dto: VerifyPaymentDto) {
    return this.payments.verify(dto);
  }
}
