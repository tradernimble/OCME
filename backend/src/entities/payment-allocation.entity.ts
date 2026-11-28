import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { Payment } from './payment.entity.js';
import type { FeeHead } from './fee-head.entity.js';

@Entity('payment_allocations')
export class PaymentAllocation {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar' })
  paymentId!: string;

  @ManyToOne('Payment', (payment: Payment) => payment.allocations, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'paymentId' })
  payment!: Payment;

  @Column({ type: 'varchar' })
  feeHeadId!: string;

  @ManyToOne('FeeHead', { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'feeHeadId' })
  feeHead!: FeeHead;

  /** Allocated amount in paise */
  @Column({ type: 'integer' })
  amountPaise!: number;

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;
}
