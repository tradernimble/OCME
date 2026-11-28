import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager } from 'typeorm';
import { allocatePayment } from '../fee-allocator/fee-allocator.js';
import { FeeHead, Payment, PaymentAllocation, Student, StudentFeeDue } from '../entities/index.js';
import { RazorpayService } from './razorpay.service.js';
import type { CreatePaymentDto, ListPaymentsQuery, VerifyPaymentDto } from './dto.js';

interface SettleParams {
  paymentId?: string;
  razorpayOrderId?: string;
  razorpayPaymentId: string;
  method?: string | null;
  utr?: string | null;
}

@Injectable()
export class PaymentsService {
  constructor(
    @InjectDataSource() private readonly ds: DataSource,
    private readonly razorpay: RazorpayService,
    private readonly config: ConfigService,
  ) {}

  list(query: ListPaymentsQuery) {
    const qb = this.ds
      .getRepository(Payment)
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.student', 'student')
      .leftJoinAndSelect('student.branch', 'branch')
      .leftJoinAndSelect('p.allocations', 'allocations')
      .leftJoinAndSelect('allocations.feeHead', 'feeHead')
      .orderBy('p.createdAt', 'DESC')
      .take(200);

    if (query.status) qb.andWhere('p.status = :status', { status: query.status });
    if (query.branchId) qb.andWhere('student.branchId = :branchId', { branchId: query.branchId });

    return qb.getMany();
  }

  async create(dto: CreatePaymentDto, userId: string) {
    const ds = this.ds;
    const student = await ds.getRepository(Student).findOne({ where: { id: dto.studentId } });
    if (!student) throw new NotFoundException('Student not found');

    const outstanding = await this.outstandingFor(student.id);
    if (outstanding <= 0) throw new BadRequestException('No outstanding dues');
    if (dto.amountPaise > outstanding) throw new BadRequestException('Amount exceeds outstanding dues');

    const repo = ds.getRepository(Payment);
    const payment = await repo.save(
      repo.create({ studentId: student.id, amountPaise: dto.amountPaise, status: 'created', createdById: userId }),
    );

    if (!this.razorpay.isConfigured) {
      // Local demo: no Razorpay keys yet, so the payment settles through /payments/verify
      payment.razorpayOrderId = `order_demo_${payment.id.slice(0, 8)}`;
      payment.status = 'pending';
      await repo.save(payment);
      return { payment, demo: true, razorpay: null, keyId: null, student: null };
    }

    const order = await this.razorpay.createOrder({
      amountPaise: dto.amountPaise,
      receipt: payment.id.slice(0, 40),
      notes: { studentId: student.id, barcode: student.barcode, paymentId: payment.id },
    });

    payment.razorpayOrderId = order.id;
    payment.status = 'pending';
    await repo.save(payment);

    return {
      payment,
      demo: false,
      razorpay: { orderId: order.id, amount: order.amount, currency: order.currency },
      keyId: this.razorpay.keyId,
      student: { name: student.name, barcode: student.barcode },
    };
  }

  async verify(dto: VerifyPaymentDto) {
    const payment = await this.ds.getRepository(Payment).findOne({ where: { id: dto.paymentId } });
    if (!payment) throw new NotFoundException('Payment not found');

    const demo = !this.razorpay.isConfigured;
    if (demo && this.config.get('NODE_ENV') === 'production') {
      throw new BadRequestException('Demo settlement is disabled in production');
    }

    if (!demo) {
      if (!dto.razorpaySignature) throw new BadRequestException('Signature required');
      if (dto.razorpayOrderId !== payment.razorpayOrderId) throw new BadRequestException('Order mismatch');
      if (!this.razorpay.verifyPaymentSignature(dto.razorpayOrderId, dto.razorpayPaymentId, dto.razorpaySignature)) {
        throw new BadRequestException('Invalid signature');
      }
    }

    await this.settle({
      paymentId: payment.id,
      razorpayOrderId: dto.razorpayOrderId,
      razorpayPaymentId: dto.razorpayPaymentId,
      method: demo ? 'upi_demo' : 'upi',
    });
    const withSplit = await this.ds.getRepository(Payment).findOneOrFail({
      where: { id: payment.id },
      relations: { allocations: { feeHead: true } },
    });
    return { payment: withSplit };
  }

  /** Webhook path: settle by Razorpay order id. Returns null when no matching payment exists. */
  async settleByOrder(orderId: string, paymentId: string, method: string | null, utr: string | null) {
    const payment = await this.ds.getRepository(Payment).findOne({ where: { razorpayOrderId: orderId } });
    if (!payment) return null;
    return this.settle({ paymentId: payment.id, razorpayOrderId: orderId, razorpayPaymentId: paymentId, method, utr });
  }

  /**
   * Marks a payment successful, splits it across outstanding dues by fee-head priority,
   * and records allocations. Idempotent: an already-successful payment is returned as-is.
   */
  settle(params: SettleParams): Promise<Payment> {
    return this.ds.transaction(async (manager: EntityManager) => {
      const paymentRepo = manager.getRepository(Payment);
      const payment = await paymentRepo.findOne({
        where: params.paymentId
          ? { id: params.paymentId }
          : { razorpayOrderId: params.razorpayOrderId ?? '' },
      });
      if (!payment) throw new NotFoundException('Payment not found');
      if (payment.status === 'success') return payment;

      const dueRepo = manager.getRepository(StudentFeeDue);
      const dues = await dueRepo.find({ where: { studentId: payment.studentId }, relations: { feeHead: true } });

      const { allocations, unallocatedPaise } = allocatePayment(
        dues.map((d) => ({
          feeHeadId: d.feeHeadId,
          outstandingPaise: d.outstandingPaise,
          priority: (d.feeHead as FeeHead | undefined)?.priority ?? 100,
        })),
        payment.amountPaise,
      );

      const allocRepo = manager.getRepository(PaymentAllocation);
      for (const alloc of allocations) {
        const due = dues.find((d) => d.feeHeadId === alloc.feeHeadId);
        if (!due) continue;
        due.outstandingPaise = Math.max(0, due.outstandingPaise - alloc.amountPaise);
        await dueRepo.save(due);
        await allocRepo.save(
          allocRepo.create({ paymentId: payment.id, feeHeadId: alloc.feeHeadId, amountPaise: alloc.amountPaise }),
        );
      }

      payment.status = 'success';
      payment.razorpayPaymentId = params.razorpayPaymentId;
      payment.method = params.method ?? payment.method;
      payment.utr = params.utr ?? payment.utr;
      payment.unallocatedPaise = unallocatedPaise;
      payment.paidAt = new Date();
      return paymentRepo.save(payment);
    });
  }

  private async outstandingFor(studentId: string): Promise<number> {
    const row = await this.ds
      .getRepository(StudentFeeDue)
      .createQueryBuilder('d')
      .select('COALESCE(SUM(d.outstandingPaise), 0)', 'total')
      .where('d.studentId = :id', { id: studentId })
      .getRawOne<{ total: number | string }>();
    return Number(row?.total ?? 0);
  }
}
