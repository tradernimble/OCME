import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { apiBaseUrl } from './api-base';
import type {
  Branch,
  DashboardData,
  FeeHead,
  FeeStructure,
  Payment,
  ReportData,
  Student,
} from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly api = apiBaseUrl();

  private get<T>(path: string, params?: Record<string, string | undefined>) {
    let httpParams = new HttpParams();
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v) httpParams = httpParams.set(k, v);
      }
    }
    return this.http.get<T>(`${this.api}${path}`, { withCredentials: true, params: httpParams });
  }

  private post<T>(path: string, body: unknown = {}) {
    return this.http.post<T>(`${this.api}${path}`, body, { withCredentials: true });
  }

  private patch<T>(path: string, body: unknown) {
    return this.http.patch<T>(`${this.api}${path}`, body, { withCredentials: true });
  }

  dashboard(): Observable<DashboardData> {
    return this.get<DashboardData>('/dashboard');
  }

  branches(): Observable<{ branches: Branch[] }> {
    return this.get('/branches');
  }

  feeHeads(): Observable<{ feeHeads: FeeHead[] }> {
    return this.get('/fee-heads');
  }

  createFeeHead(body: { code: string; name: string; priority: number }) {
    return this.post<{ feeHead: FeeHead }>('/fee-heads', body);
  }

  feeStructures(): Observable<{ feeStructures: FeeStructure[] }> {
    return this.get('/fee-structures');
  }

  students(q?: string, branchId?: string): Observable<{ students: Student[] }> {
    return this.get('/students', { q, branchId });
  }

  student(id: string): Observable<{ student: Student; payments: Payment[]; outstandingPaise: number }> {
    return this.get(`/students/${id}`);
  }

  importStudents(csv: string) {
    return this.post<{ created: number; updated: number; errors: string[] }>('/students/import', { csv });
  }

  assignFees(studentId: string, replace = true) {
    return this.post(`/students/${studentId}/assign-fees`, { replace });
  }

  bulkAssignFees() {
    return this.post<{ assigned: number; skipped: number }>('/students/assign-fees-bulk', {
      academicYear: '2026-27',
      admissionType: 'Fresh',
    });
  }

  payments(status?: string): Observable<{ payments: Payment[] }> {
    return this.get('/payments', { status });
  }

  createPayment(studentId: string, amountPaise: number) {
    return this.post<{
      payment: Payment;
      demo: boolean;
      razorpay: { orderId: string; amount: number; currency: string } | null;
      keyId: string | null;
      student: { name: string; barcode: string } | null;
    }>('/payments', { studentId, amountPaise });
  }

  verifyPayment(body: {
    paymentId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature?: string;
  }) {
    return this.post<{ payment: Payment }>('/payments/verify', body);
  }

  reports(): Observable<ReportData> {
    return this.get('/reports');
  }

  reportsCsvUrl(): string {
    return `${this.api}/reports/csv`;
  }
}
