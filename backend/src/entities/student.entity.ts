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
import type { Branch } from './branch.entity.js';
import type { StudentFeeDue } from './student-fee-due.entity.js';
import type { Payment } from './payment.entity.js';

export type StudentStatus = 'allotted' | 'admitted' | 'withdrawn';

@Entity('students')
export class Student {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', unique: true })
  barcode!: string;

  @Column({ type: 'varchar' })
  name!: string;

  @Column({ type: 'varchar', nullable: true })
  fatherName!: string | null;

  @Column({ type: 'varchar', nullable: true })
  gender!: string | null;

  @Column({ type: 'date', nullable: true })
  dob!: string | null;

  @Column({ type: 'varchar' })
  branchId!: string;

  @ManyToOne('Branch', (branch: Branch) => branch.students, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branchId' })
  branch!: Branch;

  @Column({ type: 'varchar', nullable: true })
  category!: string | null;

  @Column({ type: 'varchar', nullable: true })
  bloodGroup!: string | null;

  @Column({ type: 'text', nullable: true })
  address!: string | null;

  @Column({ type: 'varchar', default: 'allotted' })
  status!: StudentStatus;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @OneToMany('StudentFeeDue', (due: StudentFeeDue) => due.student, { cascade: true })
  dues!: StudentFeeDue[];

  @OneToMany('Payment', (payment: Payment) => payment.student)
  payments!: Payment[];

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'datetime' })
  updatedAt!: Date;
}
