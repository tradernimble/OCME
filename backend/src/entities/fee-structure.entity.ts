import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import type { Branch } from './branch.entity.js';
import type { FeeStructureLine } from './fee-structure-line.entity.js';

@Entity('fee_structures')
@Unique(['branchId', 'academicYear', 'admissionType'])
export class FeeStructure {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar' })
  branchId!: string;

  @ManyToOne('Branch', (branch: Branch) => branch.feeStructures, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'branchId' })
  branch!: Branch;

  @Column({ type: 'varchar' })
  academicYear!: string;

  @Column({ type: 'varchar', default: 'Fresh' })
  admissionType!: string;

  @Column({ type: 'boolean', default: true })
  active!: boolean;

  @OneToMany('FeeStructureLine', (line: FeeStructureLine) => line.feeStructure, { cascade: true })
  lines!: FeeStructureLine[];

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'datetime' })
  updatedAt!: Date;
}
