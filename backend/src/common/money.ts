export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

export function sumOutstanding(dues: { outstandingPaise: number }[] | undefined): number {
  return (dues ?? []).reduce((sum, d) => sum + d.outstandingPaise, 0);
}
