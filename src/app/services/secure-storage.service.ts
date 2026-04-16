import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class SecureStorageService {
  private readonly TOKEN_KEY = 'painel-auth-token';
  private readonly REFRESH_TOKEN_KEY = 'painel-refresh-token';
  private readonly EXPIRY_KEY = 'painel-token-expiry';
  private readonly SERVICE_KEY = 'painel-service-name';

  setItem(key: string, value: string): void {
    try {
      sessionStorage.setItem(key, value);
    } catch (error) {
      // Fallback silencioso se sessionStorage não disponível
    }
  }

  getItem(key: string): string | null {
    try {
      return sessionStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  removeItem(key: string): void {
    try {
      sessionStorage.removeItem(key);
    } catch (error) {
      // Ignore errors
    }
  }

  clear(): void {
    try {
      const keys = [this.TOKEN_KEY, this.REFRESH_TOKEN_KEY, this.EXPIRY_KEY, this.SERVICE_KEY];
      keys.forEach(key => sessionStorage.removeItem(key));
    } catch (error) {
      // Ignore errors
    }
  }

  isTokenExpired(): boolean {
    const expiry = this.getItem(this.EXPIRY_KEY);
    if (!expiry) return true;
    
    const expiryDate = new Date(expiry);
    const now = new Date();
    
    const bufferTime = 5 * 60 * 1000;
    return now.getTime() >= (expiryDate.getTime() - bufferTime);
  }

  getTokenExpiry(): Date | null {
    const expiry = this.getItem(this.EXPIRY_KEY);
    return expiry ? new Date(expiry) : null;
  }
}