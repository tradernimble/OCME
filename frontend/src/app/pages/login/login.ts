import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  email = 'admin@ocme.local';
  password = 'admin123';
  readonly error = signal('');
  readonly loading = signal(false);

  submit() {
    this.loading.set(true);
    this.error.set('');
    this.auth.login(this.email, this.password).subscribe({
      next: () => {
        void this.router.navigateByUrl('/');
      },
      error: (err) => {
        this.error.set(err?.error?.message || err?.error?.error || 'Login failed');
        this.loading.set(false);
      },
    });
  }
}
