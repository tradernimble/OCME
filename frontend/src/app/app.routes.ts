import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth.guard';
import { Shell } from './layout/shell';
import { LoginPage } from './pages/login/login';
import { DashboardPage } from './pages/dashboard/dashboard';
import { StudentsPage } from './pages/students/students';
import { StudentDetailPage } from './pages/student-detail/student-detail';
import { FeeHeadsPage } from './pages/fee-heads/fee-heads';
import { FeeStructuresPage } from './pages/fee-structures/fee-structures';
import { PaymentsPage } from './pages/payments/payments';
import { ReportsPage } from './pages/reports/reports';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    component: LoginPage,
  },
  {
    path: '',
    canActivate: [authGuard],
    component: Shell,
    children: [
      { path: '', component: DashboardPage },
      { path: 'students', component: StudentsPage },
      { path: 'students/:id', component: StudentDetailPage },
      { path: 'fee-heads', component: FeeHeadsPage },
      { path: 'fee-structures', component: FeeStructuresPage },
      { path: 'payments', component: PaymentsPage },
      { path: 'reports', component: ReportsPage },
    ],
  },
  { path: '**', redirectTo: '' },
];
