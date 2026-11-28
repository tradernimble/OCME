import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import type { FeeStructure } from './fee-structure.entity.js';
import type { FeeHead } from './fee-head.entity.js';

@Entity('fee_structure_lines')
@Unique(['feeStructureId', 'feeHeadId'])
export class FeeStructureLine {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar' })
  feeStructureId!: string;

  @ManyToOne('FeeStructure', (fs: FeeStructure) => fs.lines, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'feeStructureId' })
  feeStructure!: FeeStructure;

  @Column({ type: 'varchar' })
  feeHeadId!: string;

  @ManyToOne('FeeHead', { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'feeHeadId' })
  feeHead!: FeeHead;

  /** Amount in paise (1 INR = 100 paise) */
  @Column({ type: 'integer' })
  amountPaise!: number;
}
