import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '@services/auth.service';
import { ThemeService } from '@services/theme.service';
import { environment } from '@environments/environment';

import { trigger, transition, style, animate } from '@angular/animations';

@Component({
  selector: 'app-login',
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
  animations: [
    trigger('fadeIn', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-10px)' }),
        animate('300ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ]
})
export class LoginComponent implements OnInit {
  loginForm!: FormGroup;
  loading = false;
  errorMessage = '';
  footerText = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private themeService: ThemeService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.clearErrorOnFormChange();
    this.loadAppConfig();
  }

  private initializeForm(): void {
    this.loginForm = this.fb.group({
      username: ['', [Validators.required]],
      password: ['', [Validators.required]],
      service: ['', [Validators.required]]
    });
  }

  private clearErrorOnFormChange(): void {
    this.loginForm.valueChanges.subscribe(() => {
      if (this.errorMessage) {
        this.errorMessage = '';
      }
    });
  }

  private loadAppConfig(): void {
    this.footerText = environment.appConfig.footerText;
  }

  async onSubmit(): Promise<void> {
    if (this.loginForm.invalid) {
      this.showError('Todos os campos são obrigatórios.');
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    try {
      const { username, password, service } = this.loginForm.value;
      
      const loginSuccess = await this.authService.login(username, password, service);
      
      if (loginSuccess) {
        // Carregar configuração do tema após login bem-sucedido
        await this.loadThemeConfiguration();
        this.router.navigate(['/departments']);
      } else {
        this.showError('Credenciais inválidas. Verifique seus dados e tente novamente.');
      }
    } catch (error: any) {
      this.showError(error.message || 'Erro de conexão. Tente novamente em alguns instantes.');
    } finally {
      this.loading = false;
    }
  }

  private async loadThemeConfiguration(): Promise<void> {
    try {
      await this.themeService.loadThemeConfiguration();
    } catch (error) {
      console.error('Erro ao carregar configuração do tema:', error);
    }
  }

  private showError(message: string): void {
    this.errorMessage = message;
    
    setTimeout(() => {
      this.errorMessage = '';
    }, 5000);
  }
}