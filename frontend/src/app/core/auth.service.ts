import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { apiBaseUrl } from './api-base';
import type { User } from './models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly api = apiBaseUrl();

  readonly user = signal<User | null>(null);

  login(email: string, password: string): Observable<User> {
    return this.http
      .post<{ user: User }>(`${this.api}/auth/login`, { email, password }, { withCredentials: true })
      .pipe(
        tap((res) => this.user.set(res.user)),
        map((res) => res.user),
      );
  }

  logout(): void {
    this.http.post(`${this.api}/auth/logout`, {}, { withCredentials: true }).subscribe({
      complete: () => {
        this.user.set(null);
        void this.router.navigateByUrl('/login');
      },
      error: () => {
        this.user.set(null);
        void this.router.navigateByUrl('/login');
      },
    });
  }

  /** Restores the session from the httpOnly cookie on app boot / route guard. */
  restoreSession(): Observable<User | null> {
    return this.http.get<{ user: User }>(`${this.api}/auth/me`, { withCredentials: true }).pipe(
      tap((res) => this.user.set(res.user)),
      map((res) => res.user),
      catchError(() => {
        this.user.set(null);
        return of(null);
      }),
    );
  }
}
