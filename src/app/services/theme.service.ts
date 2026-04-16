import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ConfigService } from './config.service';
import { ThemeConfiguration, ThemeResponse } from '@models/theme.models';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly THEME_STORAGE_KEY = 'painel-theme-config';

  constructor(
    private http: HttpClient,
    private configService: ConfigService
  ) {}

  async loadThemeConfiguration(): Promise<ThemeConfiguration | null> {
    try {
      const config = this.configService.getConfig();
      const url = `${config.painelResultMdApiUrl}/api/v1/theme`;
      const response = await firstValueFrom(this.http.get<ThemeResponse>(url));
      const themeConfig = response.data;

      this.storeThemeConfiguration(themeConfig);
      this.applyTheme(themeConfig);
      
      return themeConfig;
    } catch (error) {
      console.error('Erro ao carregar configuração do tema, usando tema padrão:', error);
      // Em caso de erro, mantém a configuração padrão (não aplica nenhum tema)
      return null;
    }
  }

  private storeThemeConfiguration(theme: ThemeConfiguration): void {
    try {
      sessionStorage.setItem(this.THEME_STORAGE_KEY, JSON.stringify(theme));
    } catch (error) {
      console.warn('Não foi possível armazenar configuração do tema');
    }
  }

  getStoredThemeConfiguration(): ThemeConfiguration | null {
    try {
      const stored = sessionStorage.getItem(this.THEME_STORAGE_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch (error) {
      return null;
    }
  }

  applyTheme(theme: ThemeConfiguration): void {
    const root = document.documentElement;
    
    root.style.setProperty('--primary-color', theme.primaryColor);
    root.style.setProperty('--primary-light', theme.primaryLight);
    
    // Gerar primary-dark baseado na cor primária (20% mais escura)
    const primaryDark = this.darkenColor(theme.primaryColor, 20);
    root.style.setProperty('--primary-dark', primaryDark);
  }

  resetToDefaultTheme(): void {
    const root = document.documentElement;
    
    // Voltar para as cores padrão do sistema
    root.style.setProperty('--primary-color', '#5B538D');
    root.style.setProperty('--primary-light', '#7A73A8');
    root.style.setProperty('--primary-dark', '#453F6B');
    
    // Limpar configuração armazenada
    try {
      sessionStorage.removeItem(this.THEME_STORAGE_KEY);
    } catch (error) {
      // Ignore
    }
  }

  private darkenColor(hex: string, percent: number): string {
    // Remove # se existir
    hex = hex.replace('#', '');
    
    // Converte para RGB
    const num = parseInt(hex, 16);
    const r = (num >> 16) * (1 - percent / 100);
    const g = ((num >> 8) & 0x00FF) * (1 - percent / 100);
    const b = (num & 0x0000FF) * (1 - percent / 100);
    
    // Converte de volta para hex
    return `#${Math.floor(r).toString(16).padStart(2, '0')}${Math.floor(g).toString(16).padStart(2, '0')}${Math.floor(b).toString(16).padStart(2, '0')}`;
  }

  // Método para aplicar tema armazenado na inicialização
  initializeTheme(): void {
    const storedTheme = this.getStoredThemeConfiguration();
    if (storedTheme) {
      this.applyTheme(storedTheme);
    }
  }
}