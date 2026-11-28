import { describe, expect, it } from 'vitest';
import { allocatePayment } from './fee-allocator.js';

const dues = [
  { feeHeadId: 'caution', outstandingPaise: 50000, priority: 4 },
  { feeHeadId: 'tuition', outstandingPaise: 300000, priority: 1 },
  { feeHeadId: 'sports', outstandingPaise: 50000, priority: 3 },
  { feeHeadId: 'dev', outstandingPaise: 100000, priority: 2 },
];

describe('allocatePayment', () => {
  it('splits a full INR 5000 receipt by priority', () => {
    const { allocations, unallocatedPaise } = allocatePayment(dues, 500000);
    expect(allocations).toEqual([
      { feeHeadId: 'tuition', amountPaise: 300000 },
      { feeHeadId: 'dev', amountPaise: 100000 },
      { feeHeadId: 'sports', amountPaise: 50000 },
      { feeHeadId: 'caution', amountPaise: 50000 },
    ]);
    expect(unallocatedPaise).toBe(0);
  });

  it('fills higher-priority heads first on a partial payment', () => {
    const { allocations } = allocatePayment(dues, 120000);
    expect(allocations).toEqual([
      { feeHeadId: 'tuition', amountPaise: 120000 },
    ]);
  });

  it('returns overpayment as unallocated', () => {
    const { allocations, unallocatedPaise } = allocatePayment(dues, 600000);
    expect(allocations.reduce((s, a) => s + a.amountPaise, 0)).toBe(500000);
    expect(unallocatedPaise).toBe(100000);
  });

  it('ignores zero-outstanding dues and non-positive amounts', () => {
    expect(allocatePayment([{ feeHeadId: 'x', outstandingPaise: 0, priority: 1 }], 1000).allocations).toEqual([]);
    expect(allocatePayment(dues, 0)).toEqual({ allocations: [], unallocatedPaise: 0 });
  });
});
