import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { Student } from './student.entity.js';
import type { User } from './user.entity.js';
import type { PaymentAllocation } from './payment-allocation.entity.js';

export type PaymentStatus = 'created' | 'pending' | 'success' | 'failed' | 'cancelled';

@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar' })
  studentId!: string;

  @ManyToOne('Student', (student: Student) => student.payments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'studentId' })
  student!: Student;

  /** Gross amount in paise */
  @Column({ type: 'integer' })
  amountPaise!: number;

  @Column({ type: 'varchar', default: 'created' })
  status!: PaymentStatus;

  @Column({ type: 'varchar', nullable: true, unique: true })
  razorpayOrderId!: string | null;

  @Column({ type: 'varchar', nullable: true, unique: true })
  razorpayPaymentId!: string | null;

  @Column({ type: 'varchar', nullable: true })
  method!: string | null;

  @Column({ type: 'varchar', nullable: true })
  utr!: string | null;

  @Column({ type: 'integer', default: 0 })
  unallocatedPaise!: number;

  @Column({ type: 'varchar', nullable: true })
  createdById!: string | null;

  @ManyToOne('User', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'createdById' })
  createdBy!: User | null;

  @Column({ type: 'datetime', nullable: true })
  paidAt!: Date | null;

  @OneToMany('PaymentAllocation', (a: PaymentAllocation) => a.payment, { cascade: true })
  allocations!: PaymentAllocation[];

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'datetime' })
  updatedAt!: Date;
}
