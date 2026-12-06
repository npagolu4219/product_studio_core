import { Routes } from '@angular/router';
import { PSC_ROUTES } from './psc.routes';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./core/pages/login/login.component').then(m => m.LoginComponent), title: 'Sign in · Product Studio' },
  ...PSC_ROUTES,
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: '**', redirectTo: '/psc/home' }
];
