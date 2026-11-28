import { BadRequestException, Controller, Headers, HttpCode, Post, Req, type RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { Public } from '../common/auth.js';
import { PaymentsService } from './payments.service.js';
import { RazorpayService } from './razorpay.service.js';

interface RazorpayWebhookEvent {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        method?: string;
        acquirer_data?: { utr?: string };
      };
    };
  };
}

@Controller('webhooks')
export class WebhooksController {
  constructor(
    private readonly payments: PaymentsService,
    private readonly razorpay: RazorpayService,
  ) {}

  /** Razorpay calls this server-to-server, so it is exempt from session auth and verified by HMAC instead. */
  @Public()
  @Post('razorpay')
  @HttpCode(200)
  async razorpayWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-razorpay-signature') signature: string | undefined,
  ) {
    const raw = req.rawBody;
    if (!raw || !this.razorpay.verifyWebhookSignature(raw, signature)) {
      throw new BadRequestException('Invalid signature');
    }

    const event = JSON.parse(raw.toString('utf8')) as RazorpayWebhookEvent;
    if (event.event === 'payment.captured') {
      const entity = event.payload?.payment?.entity;
      if (entity?.id && entity.order_id) {
        await this.payments.settleByOrder(entity.order_id, entity.id, entity.method ?? null, entity.acquirer_data?.utr ?? null);
      }
    }
    return { ok: true };
  }
}
