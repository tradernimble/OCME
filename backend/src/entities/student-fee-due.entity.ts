import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import type { Student } from './student.entity.js';
import type { FeeHead } from './fee-head.entity.js';

@Entity('student_fee_dues')
@Unique(['studentId', 'feeHeadId'])
export class StudentFeeDue {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar' })
  studentId!: string;

  @ManyToOne('Student', (student: Student) => student.dues, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'studentId' })
  student!: Student;

  @Column({ type: 'varchar' })
  feeHeadId!: string;

  @ManyToOne('FeeHead', { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'feeHeadId' })
  feeHead!: FeeHead;

  /** Original due in paise */
  @Column({ type: 'integer' })
  duePaise!: number;

  /** Remaining outstanding in paise */
  @Column({ type: 'integer' })
  outstandingPaise!: number;

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'datetime' })
  updatedAt!: Date;
}
