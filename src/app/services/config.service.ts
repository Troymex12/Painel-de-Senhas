import { Injectable } from '@angular/core';
import { AuthConfig } from '@models/auth.models';
import { environment } from '@environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ConfigService {
  private readonly config: AuthConfig;

  constructor() {
    this.config = { ...environment.apiConfig };
    this.loadConfigFromEnvironment();
  }

  getConfig(): AuthConfig {
    return { ...this.config };
  }

  updateConfig(newConfig: Partial<AuthConfig>): void {
    Object.assign(this.config, newConfig);
    this.saveConfigToStorage();
  }

  private loadConfigFromEnvironment(): void {
    const storedConfig = localStorage.getItem('painel-auth-config');
    if (storedConfig) {
      try {
        const parsedConfig = JSON.parse(storedConfig);
        Object.assign(this.config, parsedConfig);
      } catch (error) {
        console.warn('Failed to parse stored config, using environment defaults');
      }
    }

    if (typeof window !== 'undefined' && (window as any).ENV_CONFIG) {
      Object.assign(this.config, (window as any).ENV_CONFIG);
    }
  }

  private saveConfigToStorage(): void {
    localStorage.setItem('painel-auth-config', JSON.stringify(this.config));
  }

  resetToDefaults(): void {
    Object.assign(this.config, environment.apiConfig);
    this.saveConfigToStorage();
  }
}