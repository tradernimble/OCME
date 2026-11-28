import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { formatINR } from '../../core/money';
import type { DashboardData } from '../../core/models';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, DatePipe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class DashboardPage implements OnInit {
  private readonly api = inject(ApiService);

  readonly data = signal<DashboardData | null>(null);
  readonly error = signal('');
  readonly formatINR = formatINR;

  ngOnInit() {
    this.api.dashboard().subscribe({
      next: (data) => this.data.set(data),
      error: (err) => this.error.set(err?.error?.message || 'Failed to load dashboard'),
    });
  }

  maxHead(): number {
    const heads = this.data()?.byHead ?? [];
    return Math.max(1, ...heads.map((h) => h.totalPaise));
  }
}
