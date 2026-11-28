export interface DueInput {
  feeHeadId: string;
  outstandingPaise: number;
  priority: number;
}

export interface AllocationResult {
  feeHeadId: string;
  amountPaise: number;
}

/**
 * Splits a receipt across outstanding dues in fee-head priority order (ascending).
 * Anything left after every outstanding due is covered is returned as unallocated.
 */
export function allocatePayment(
  dues: DueInput[],
  amountPaise: number,
): { allocations: AllocationResult[]; unallocatedPaise: number } {
  if (amountPaise <= 0) return { allocations: [], unallocatedPaise: 0 };

  const ordered = dues
    .filter((d) => d.outstandingPaise > 0)
    .sort((a, b) => a.priority - b.priority || a.feeHeadId.localeCompare(b.feeHeadId));

  const allocations: AllocationResult[] = [];
  let remaining = amountPaise;

  for (const due of ordered) {
    if (remaining <= 0) break;
    const take = Math.min(due.outstandingPaise, remaining);
    allocations.push({ feeHeadId: due.feeHeadId, amountPaise: take });
    remaining -= take;
  }

  return { allocations, unallocatedPaise: remaining };
}
