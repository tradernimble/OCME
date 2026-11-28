import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './shell.html',
  styleUrl: './shell.css',
})
export class Shell {
  readonly auth = inject(AuthService);

  readonly nav = [
    { path: '/', label: 'Dashboard', exact: true },
    { path: '/students', label: 'Students', exact: false },
    { path: '/fee-heads', label: 'Fee Heads', exact: false },
    { path: '/fee-structures', label: 'Fee Structures', exact: false },
    { path: '/payments', label: 'Payments', exact: false },
    { path: '/reports', label: 'Reports', exact: false },
  ];

  logout() {
    this.auth.logout();
  }
}
