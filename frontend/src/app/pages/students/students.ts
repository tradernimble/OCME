import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { formatINR } from '../../core/money';
import type { Branch, Student } from '../../core/models';

@Component({
  selector: 'app-students',
  imports: [FormsModule, RouterLink],
  templateUrl: './students.html',
  styleUrl: './students.css',
})
export class StudentsPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);

  readonly students = signal<Student[]>([]);
  readonly branches = signal<Branch[]>([]);
  readonly message = signal('');
  readonly showImport = signal(false);
  readonly formatINR = formatINR;

  q = '';
  branchId = '';

  ngOnInit() {
    this.showImport.set(this.route.snapshot.queryParamMap.get('import') === '1');
    this.q = this.route.snapshot.queryParamMap.get('q') || '';
    this.api.branches().subscribe((r) => this.branches.set(r.branches));
    this.load();
  }

  load() {
    this.api.students(this.q || undefined, this.branchId || undefined).subscribe({
      next: (r) => this.students.set(r.students),
      error: (err) => this.message.set(err?.error?.message || 'Failed to load students'),
    });
  }

  onImport(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const csv = String(reader.result || '');
      this.api.importStudents(csv).subscribe({
        next: (r) => {
          this.message.set(
            `Imported: ${r.created} created, ${r.updated} updated` +
              (r.errors?.length ? `. ${r.errors.length} row issues.` : ''),
          );
          this.showImport.set(false);
          this.load();
        },
        error: (err) => this.message.set(err?.error?.message || 'Import failed'),
      });
    };
    reader.readAsText(file);
  }

  assignAll() {
    this.api.bulkAssignFees().subscribe({
      next: (r) => {
        this.message.set(`Assigned fees to ${r.assigned} students (${r.skipped} skipped)`);
        this.load();
      },
      error: (err) => this.message.set(err?.error?.message || 'Assign failed'),
    });
  }
}
