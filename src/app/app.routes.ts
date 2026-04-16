import { Routes } from '@angular/router';
import { LoginComponent } from '@pages/login/login.component';
import { DepartmentsComponent } from '@pages/departments/departments.component';
import { TicketsComponent } from '@pages/tickets/tickets.component';

export const routes: Routes = [
  { 
    path: '', 
    redirectTo: '/login', 
    pathMatch: 'full' 
  },
  { 
    path: 'login', 
    component: LoginComponent 
  },
  { 
    path: 'departments', 
    component: DepartmentsComponent 
  },
  { 
    path: 'tickets', 
    component: TicketsComponent 
  },
  { 
    path: '**', 
    redirectTo: '/login' 
  }
];