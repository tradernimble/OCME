import { User } from './user.entity.js';
import { Branch } from './branch.entity.js';
import { FeeHead } from './fee-head.entity.js';
import { FeeStructure } from './fee-structure.entity.js';
import { FeeStructureLine } from './fee-structure-line.entity.js';
import { Student } from './student.entity.js';
import { StudentFeeDue } from './student-fee-due.entity.js';
import { Payment } from './payment.entity.js';
import { PaymentAllocation } from './payment-allocation.entity.js';

export {
  User,
  Branch,
  FeeHead,
  FeeStructure,
  FeeStructureLine,
  Student,
  StudentFeeDue,
  Payment,
  PaymentAllocation,
};

export const entities = [
  User,
  Branch,
  FeeHead,
  FeeStructure,
  FeeStructureLine,
  Student,
  StudentFeeDue,
  Payment,
  PaymentAllocation,
];
