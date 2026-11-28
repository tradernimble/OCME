import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { formatINR } from '../../core/money';
import type { Payment } from '../../core/models';

@Component({
  selector: 'app-payments',
  imports: [RouterLink, DatePipe],
  templateUrl: './payments.html',
  styleUrl: './payments.css',
})
export class PaymentsPage implements OnInit {
  private readonly api = inject(ApiService);

  readonly payments = signal<Payment[]>([]);
  readonly formatINR = formatINR;

  ngOnInit() {
    this.api.payments().subscribe({
      next: (r) => this.payments.set(r.payments),
    });
  }

  splitLabel(p: Payment): string {
    if (!p.allocations?.length) return '—';
    return p.allocations
      .map((a) => `${a.feeHead?.name || 'Head'} ${formatINR(a.amountPaise)}`)
      .join(' · ');
  }
}
