import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { FeeHead, Payment, PaymentAllocation } from '../entities/index.js';

export interface ReportRow {
  branch: string;
  feeHead: string;
  feeHeadCode: string;
  totalPaise: number;
}

@Injectable()
export class ReportsService {
  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  /** Accumulated allocations by branch and fee head for successful payments in a date range */
  async accumulated(from?: string, to?: string) {
    const qb = this.ds
      .getRepository(PaymentAllocation)
      .createQueryBuilder('a')
      .innerJoin(Payment, 'p', 'p.id = a.paymentId')
      .innerJoin(FeeHead, 'h', 'h.id = a.feeHeadId')
      .innerJoin('p.student', 's')
      .innerJoin('s.branch', 'b')
      .select('h.name', 'feeHead')
      .addSelect('h.code', 'feeHeadCode')
      .addSelect('b.name', 'branch')
      .addSelect('COALESCE(SUM(a.amountPaise), 0)', 'totalPaise')
      .where('p.status = :status', { status: 'success' })
      .groupBy('h.id')
      .addGroupBy('h.name')
      .addGroupBy('h.code')
      .addGroupBy('h.priority')
      .addGroupBy('b.id')
      .addGroupBy('b.name')
      .orderBy('b.name', 'ASC')
      .addOrderBy('h.priority', 'ASC');

    if (from) qb.andWhere('p.paidAt >= :from', { from: new Date(from) });
    if (to) qb.andWhere('p.paidAt <= :to', { to: new Date(to) });

    const raw = await qb.getRawMany<{ feeHead: string; feeHeadCode: string; branch: string; totalPaise: number | string }>();
    const rows: ReportRow[] = raw.map((r) => ({
      feeHead: r.feeHead,
      feeHeadCode: r.feeHeadCode,
      branch: r.branch,
      totalPaise: Number(r.totalPaise),
    }));

    return {
      rows,
      byHead: sumBy(rows, (r) => r.feeHead),
      byBranch: sumBy(rows, (r) => r.branch),
    };
  }

  async csv(from?: string, to?: string): Promise<string> {
    const { rows } = await this.accumulated(from, to);
    const header = 'Branch,Fee Head,Code,Amount (INR)';
    const lines = rows.map(
      (r) => `"${r.branch}","${r.feeHead}","${r.feeHeadCode}",${(r.totalPaise / 100).toFixed(2)}`,
    );
    return [header, ...lines].join('\n');
  }

  async dashboard() {
    const dueRow = await this.ds
      .getRepository('StudentFeeDue')
      .createQueryBuilder('d')
      .select('COALESCE(SUM(d.outstandingPaise), 0)', 'total')
      .getRawOne<{ total: number | string }>();

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const sumSuccess = (since?: Date) => {
      const qb = this.ds
        .getRepository(Payment)
        .createQueryBuilder('p')
        .select('COALESCE(SUM(p.amountPaise), 0)', 'total')
        .where('p.status = :status', { status: 'success' });
      if (since) qb.andWhere('p.paidAt >= :since', { since });
      return qb.getRawOne<{ total: number | string }>();
    };

    const [studentCount, allottedCount, collectedToday, collectedAll, byHead, recent] = await Promise.all([
      this.ds.getRepository('Student').count(),
      this.ds.getRepository('Student').count({ where: { status: 'allotted' } }),
      sumSuccess(startOfToday),
      sumSuccess(),
      this.accumulated().then((r) => r.byHead),
      this.ds.getRepository(Payment).find({
        where: { status: 'success' },
        relations: { student: { branch: true } },
        order: { paidAt: 'DESC' },
        take: 8,
      }),
    ]);

    return {
      kpis: {
        students: studentCount,
        allotted: allottedCount,
        outstandingPaise: Number(dueRow?.total ?? 0),
        collectedTodayPaise: Number(collectedToday?.total ?? 0),
        collectedAllPaise: Number(collectedAll?.total ?? 0),
      },
      byHead: byHead.map((h) => ({ name: h.name, totalPaise: h.totalPaise })),
      recentPayments: recent.map((p) => ({
        id: p.id,
        amountPaise: p.amountPaise,
        paidAt: p.paidAt,
        method: p.method,
        studentName: p.student?.name,
        barcode: p.student?.barcode,
        branch: p.student?.branch?.name,
      })),
    };
  }
}

function sumBy(rows: ReportRow[], key: (r: ReportRow) => string) {
  const map = new Map<string, number>();
  for (const r of rows) map.set(key(r), (map.get(key(r)) ?? 0) + r.totalPaise);
  return [...map.entries()].map(([name, totalPaise]) => ({ name, totalPaise }));
}
