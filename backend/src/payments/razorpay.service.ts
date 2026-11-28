import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import crypto from 'node:crypto';
import Razorpay from 'razorpay';

@Injectable()
export class RazorpayService {
  private client: Razorpay | null = null;

  constructor(private readonly config: ConfigService) {}

  /** True only when real (non-placeholder) Razorpay keys are configured */
  get isConfigured(): boolean {
    const keyId = this.config.get<string>('RAZORPAY_KEY_ID') ?? '';
    const secret = this.config.get<string>('RAZORPAY_KEY_SECRET') ?? '';
    return keyId.length > 0 && !keyId.includes('placeholder') && secret.length > 0 && !secret.includes('placeholder');
  }

  get keyId(): string | null {
    return this.isConfigured ? (this.config.get<string>('RAZORPAY_KEY_ID') ?? null) : null;
  }

  async createOrder(params: { amountPaise: number; receipt: string; notes: Record<string, string> }) {
    const order = await this.getClient().orders.create({
      amount: params.amountPaise,
      currency: 'INR',
      receipt: params.receipt,
      notes: params.notes,
    });
    return { id: order.id, amount: Number(order.amount), currency: order.currency as string };
  }

  verifyPaymentSignature(orderId: string, paymentId: string, signature: string): boolean {
    const secret = this.config.get<string>('RAZORPAY_KEY_SECRET') ?? '';
    const expected = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
    return safeEqual(expected, signature);
  }

  verifyWebhookSignature(rawBody: Buffer, signature: string | undefined): boolean {
    const secret = this.config.get<string>('RAZORPAY_WEBHOOK_SECRET') ?? '';
    if (!secret || !signature) return false;
    const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
    return safeEqual(expected, signature);
  }

  private getClient(): Razorpay {
    if (!this.client) {
      this.client = new Razorpay({
        key_id: this.config.getOrThrow<string>('RAZORPAY_KEY_ID'),
        key_secret: this.config.getOrThrow<string>('RAZORPAY_KEY_SECRET'),
      });
    }
    return this.client;
  }
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}
