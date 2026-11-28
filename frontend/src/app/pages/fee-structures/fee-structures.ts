import { Component, OnInit, inject, signal } from '@angular/core';
import { ApiService } from '../../core/api.service';
import { formatINR } from '../../core/money';
import type { FeeStructure } from '../../core/models';

@Component({
  selector: 'app-fee-structures',
  imports: [],
  templateUrl: './fee-structures.html',
  styleUrl: './fee-structures.css',
})
export class FeeStructuresPage implements OnInit {
  private readonly api = inject(ApiService);

  readonly structures = signal<FeeStructure[]>([]);
  readonly formatINR = formatINR;

  ngOnInit() {
    this.api.feeStructures().subscribe({
      next: (r) => this.structures.set(r.feeStructures),
    });
  }

  total(s: FeeStructure): number {
    return s.lines.reduce((sum, l) => sum + l.amountPaise, 0);
  }
}
