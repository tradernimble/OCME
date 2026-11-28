export type UserRole = 'admin' | 'cashier';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export interface Branch {
  id: string;
  code: string;
  name: string;
  active: boolean;
}

export interface FeeHead {
  id: string;
  code: string;
  name: string;
  priority: number;
  active: boolean;
}

export interface FeeStructureLine {
  id?: string;
  feeHeadId: string;
  amountPaise: number;
  feeHead?: FeeHead;
}

export interface FeeStructure {
  id: string;
  academicYear: string;
  admissionType: string;
  branch?: Branch;
  lines: FeeStructureLine[];
}

export interface StudentDue {
  id: string;
  feeHeadId: string;
  duePaise: number;
  outstandingPaise: number;
  feeHead?: FeeHead;
}

export interface Student {
  id: string;
  barcode: string;
  name: string;
  fatherName?: string | null;
  gender?: string | null;
  dob?: string | null;
  branchId: string;
  branch?: Branch;
  category?: string | null;
  bloodGroup?: string | null;
  address?: string | null;
  status: string;
  notes?: string | null;
  dues?: StudentDue[];
  outstandingPaise?: number;
}

export interface PaymentAllocation {
  id: string;
  amountPaise: number;
  feeHead?: FeeHead;
}

export interface Payment {
  id: string;
  studentId: string;
  amountPaise: number;
  status: string;
  method?: string | null;
  razorpayOrderId?: string | null;
  paidAt?: string | null;
  createdAt: string;
  student?: Student;
  allocations?: PaymentAllocation[];
}

export interface DashboardData {
  kpis: {
    students: number;
    allotted: number;
    outstandingPaise: number;
    collectedTodayPaise: number;
    collectedAllPaise: number;
  };
  byHead: { name: string; totalPaise: number }[];
  recentPayments: {
    id: string;
    amountPaise: number;
    paidAt: string | null;
    method: string | null;
    studentName?: string;
    barcode?: string;
    branch?: string;
  }[];
}

export interface ReportData {
  rows: { branch: string; feeHead: string; feeHeadCode: string; totalPaise: number }[];
  byHead: { name: string; totalPaise: number }[];
  byBranch: { name: string; totalPaise: number }[];
}
