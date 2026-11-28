import { Module } from '@nestjs/common';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';
import { RazorpayService } from './razorpay.service.js';
import { WebhooksController } from './webhooks.controller.js';

@Module({
  controllers: [PaymentsController, WebhooksController],
  providers: [PaymentsService, RazorpayService],
})
export class PaymentsModule {}
