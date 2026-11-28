import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ApiService } from '../../core/api.service';
import { formatINR } from '../../core/money';
import type { ReportData } from '../../core/models';

@Component({
  selector: 'app-reports',
  imports: [],
  templateUrl: './reports.html',
  styleUrl: './reports.css',
})
export class ReportsPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly http = inject(HttpClient);

  readonly report = signal<ReportData | null>(null);
  readonly formatINR = formatINR;

  ngOnInit() {
    this.api.reports().subscribe({
      next: (r) => this.report.set(r),
    });
  }

  max(values: { totalPaise: number }[]): number {
    return Math.max(1, ...values.map((v) => v.totalPaise));
  }

  exportCsv() {
    this.http
      .get(this.api.reportsCsvUrl(), { responseType: 'text', withCredentials: true })
      .subscribe((csv) => {
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'fee-report.csv';
        a.click();
        URL.revokeObjectURL(url);
      });
  }
}
