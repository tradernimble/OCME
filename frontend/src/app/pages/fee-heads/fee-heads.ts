import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import type { FeeHead } from '../../core/models';

@Component({
  selector: 'app-fee-heads',
  imports: [FormsModule],
  templateUrl: './fee-heads.html',
  styleUrl: './fee-heads.css',
})
export class FeeHeadsPage implements OnInit {
  private readonly api = inject(ApiService);

  readonly feeHeads = signal<FeeHead[]>([]);
  readonly message = signal('');

  code = '';
  name = '';
  priority = '10';

  ngOnInit() {
    this.load();
  }

  load() {
    this.api.feeHeads().subscribe({
      next: (r) => this.feeHeads.set(r.feeHeads),
      error: (err) => this.message.set(err?.error?.message || 'Failed to load fee heads'),
    });
  }

  create() {
    this.api
      .createFeeHead({
        code: this.code,
        name: this.name,
        priority: Number(this.priority),
      })
      .subscribe({
        next: () => {
          this.code = '';
          this.name = '';
          this.message.set('Fee head created');
          this.load();
        },
        error: (err) => this.message.set(err?.error?.message || 'Failed'),
      });
  }
}
