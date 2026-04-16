import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '@services/auth.service';
import { DepartmentService } from '@services/department.service';
import { ThemeService } from '@services/theme.service';
import { Department } from '@models/department.models';
import { environment } from '@environments/environment';

import { trigger, transition, style, animate } from '@angular/animations';

@Component({
  selector: 'app-departments',
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  templateUrl: './departments.component.html',
  styleUrl: './departments.component.scss',
  animations: [
    trigger('fadeIn', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-10px)' }),
        animate('300ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ]
})
export class DepartmentsComponent implements OnInit {
  departmentForm!: FormGroup;
  loading = false;
  loadingDepartments = false;
  errorMessage = '';
  serviceName = '';
  footerText = '';
  departments: Department[] = [];

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private departmentService: DepartmentService,
    private themeService: ThemeService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.clearErrorOnFormChange();
    this.checkAuthentication();
    this.loadUserData();
    this.loadDepartments();
    this.initializeTheme();
  }

  private initializeForm(): void {
    this.departmentForm = this.fb.group({
      department: ['', [Validators.required]]
    });
  }

  private clearErrorOnFormChange(): void {
    this.departmentForm.valueChanges.subscribe(() => {
      if (this.errorMessage) {
        this.errorMessage = '';
      }
    });
  }

  private checkAuthentication(): void {
    const token = this.authService.getToken();
    if (!token || this.authService.isTokenExpired()) {
      this.router.navigate(['/login']);
    }
  }

  private loadUserData(): void {
    this.serviceName = this.authService.getServiceName() || 'Serviço';
    this.footerText = environment.appConfig.footerText;
  }

  private async loadDepartments(): Promise<void> {
    this.loadingDepartments = true;
    this.errorMessage = '';

    try {
      this.departments = await this.departmentService.getDepartments();
    } catch (error: any) {
      this.showError(error.message || 'Erro ao carregar setores. Tente novamente.');
      this.departments = [];
    } finally {
      this.loadingDepartments = false;
    }
  }

  async onSubmit(): Promise<void> {
    if (this.departmentForm.invalid) {
      this.showError('Por favor, selecione um setor para continuar.');
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    try {
      const { department } = this.departmentForm.value;
      
      await this.simulateLoadDepartmentData(department);
      
      const selectedDepartment = this.departments.find(d => d.id === parseInt(department));
      
      if (selectedDepartment) {
        this.router.navigate(['/tickets'], {
          queryParams: {
            departmentId: selectedDepartment.id,
            departmentName: selectedDepartment.description
          }
        });
      }
    } catch (error: any) {
      this.showError('Erro ao carregar dados do setor. Tente novamente.');
    } finally {
      this.loading = false;
    }
  }

  private async simulateLoadDepartmentData(departmentId: number): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 1200));
  }

  private initializeTheme(): void {
    this.themeService.initializeTheme();
  }

  logout(): void {
    if (confirm('Deseja realmente sair do sistema?')) {
      this.authService.logout();
      this.router.navigate(['/login']);
    }
  }

  private showError(message: string): void {
    this.errorMessage = message;
    
    setTimeout(() => {
      this.errorMessage = '';
    }, 5000);
  }
}