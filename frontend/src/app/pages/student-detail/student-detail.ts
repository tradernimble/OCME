import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { formatINR, paiseToRupees, rupeesToPaise } from '../../core/money';
import type { Payment, Student } from '../../core/models';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

@Component({
  selector: 'app-student-detail',
  imports: [FormsModule, DatePipe],
  templateUrl: './student-detail.html',
  styleUrl: './student-detail.css',
})
export class StudentDetailPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);

  readonly student = signal<Student | null>(null);
  readonly payments = signal<Payment[]>([]);
  readonly outstandingPaise = signal(0);
  readonly message = signal('');
  readonly busy = signal(false);
  readonly formatINR = formatINR;

  amountRupees = '';
  private studentId = '';

  ngOnInit() {
    this.studentId = this.route.snapshot.paramMap.get('id') || '';
    this.load();
    this.ensureRazorpayScript();
  }

  load() {
    this.api.student(this.studentId).subscribe({
      next: (r) => {
        this.student.set(r.student);
        this.payments.set(r.payments);
        this.outstandingPaise.set(r.outstandingPaise);
        this.amountRupees = String(paiseToRupees(r.outstandingPaise));
      },
      error: (err) => this.message.set(err?.error?.message || 'Failed to load student'),
    });
  }

  sortedDues() {
    return [...(this.student()?.dues ?? [])].sort(
      (a, b) => (a.feeHead?.priority ?? 100) - (b.feeHead?.priority ?? 100),
    );
  }

  assignFees() {
    this.busy.set(true);
    this.message.set('');
    this.api.assignFees(this.studentId, true).subscribe({
      next: () => {
        this.message.set('Fee dues assigned from branch structure');
        this.busy.set(false);
        this.load();
      },
      error: (err) => {
        this.message.set(err?.error?.message || 'Assign failed');
        this.busy.set(false);
      },
    });
  }

  collectPayment() {
    const amountPaise = rupeesToPaise(Number(this.amountRupees));
    if (!amountPaise || amountPaise <= 0) {
      this.message.set('Enter a valid amount');
      return;
    }

    this.busy.set(true);
    this.message.set('');
    this.api.createPayment(this.studentId, amountPaise).subscribe({
      next: (json) => {
        if (json.demo) {
          this.api
            .verifyPayment({
              paymentId: json.payment.id,
              razorpayOrderId: json.payment.razorpayOrderId || '',
              razorpayPaymentId: `pay_demo_${Date.now()}`,
            })
            .subscribe({
              next: () => {
                this.message.set('Demo UPI payment settled and allocated by fee-head priority');
                this.busy.set(false);
                this.load();
              },
              error: (err) => {
                this.message.set(err?.error?.message || 'Demo settle failed');
                this.busy.set(false);
              },
            });
          return;
        }

        if (!window.Razorpay || !json.razorpay || !json.keyId) {
          this.message.set('Razorpay checkout is not available');
          this.busy.set(false);
          return;
        }

        const student = this.student();
        const rzp = new window.Razorpay({
          key: json.keyId,
          amount: json.razorpay.amount,
          currency: json.razorpay.currency,
          name: 'OCME Fee ERP',
          description: `Fee payment · ${json.student?.barcode || ''}`,
          order_id: json.razorpay.orderId,
          prefill: { name: student?.name },
          theme: { color: '#E11D2E' },
          handler: (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            this.api
              .verifyPayment({
                paymentId: json.payment.id,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              })
              .subscribe({
                next: () => {
                  this.message.set('Payment successful — allocated to fee heads');
                  this.busy.set(false);
                  this.load();
                },
                error: (err) => {
                  this.message.set(err?.error?.message || 'Verification failed');
                  this.busy.set(false);
                },
              });
          },
        });
        rzp.open();
        this.busy.set(false);
      },
      error: (err) => {
        this.message.set(err?.error?.message || 'Payment create failed');
        this.busy.set(false);
      },
    });
  }

  private ensureRazorpayScript() {
    if (document.getElementById('razorpay-checkout')) return;
    const script = document.createElement('script');
    script.id = 'razorpay-checkout';
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    document.body.appendChild(script);
  }
}
