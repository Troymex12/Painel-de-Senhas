import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Observable, firstValueFrom, timer } from 'rxjs';
import { ConfigService } from './config.service';
import { SecureStorageService } from './secure-storage.service';
import { ThemeService } from './theme.service';
import { 
  ServiceAliasResponse, 
  AuthRequest, 
  AuthResponse, 
  LoginUserResponse,
  AuthConfig 
} from '@models/auth.models';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly TOKEN_KEY = 'painel-auth-token';
  private readonly REFRESH_TOKEN_KEY = 'painel-refresh-token';
  private readonly EXPIRY_KEY = 'painel-token-expiry';
  private readonly SERVICE_KEY = 'painel-service-name';

  private isAuthenticatedSubject = new BehaviorSubject<boolean>(false);
  public isAuthenticated$ = this.isAuthenticatedSubject.asObservable();
  private refreshTimer?: any;

  constructor(
    private http: HttpClient,
    private configService: ConfigService,
    private secureStorage: SecureStorageService,
    private themeService: ThemeService
  ) {
    this.checkStoredToken();
  }

  async login(username: string, password: string, serviceAlias: string): Promise<boolean> {
    try {
      const config = this.configService.getConfig();
      const serviceData = await this.getServiceData(serviceAlias, config);
      const authData = await this.performAuthentication(
        username, 
        password, 
        serviceData.data.serviceId, 
        serviceData.data.productId,
        config
      );

      this.storeTokenData(authData, serviceAlias);
      this.isAuthenticatedSubject.next(true);
      
      return true;
    } catch (error) {
      console.error('Login failed:', error);
      throw this.handleAuthError(error);
    }
  }

  private async getServiceData(alias: string, config: AuthConfig): Promise<ServiceAliasResponse> {
    const url = `${config.painelResultMdApiUrl}/api/v1/services-panel/alias/${alias}`;
    
    try {
      const response = await firstValueFrom(
        this.http.get<ServiceAliasResponse>(url)
      );
      return response;
    } catch (error) {
      throw new Error('Serviço não encontrado. Verifique o código do serviço.');
    }
  }

  private async performAuthentication(
    username: string, 
    password: string, 
    serviceId: number, 
    productId: number,
    config: AuthConfig
  ): Promise<AuthResponse | LoginUserResponse> {
    const authRequest: AuthRequest = {
      userName: username,
      password: password,
      serviceId: serviceId,
      productId: productId
    };

    // console.log('PerformAuthentication: Request body:', authRequest);

    try {
      if (config.useAlternativeLogin) {
        const url = `${config.painelResultMdApiUrl}/api/v1/login/login-user`;
        // console.log('PerformAuthentication: Chamando endpoint alternativo:', url);
        return await firstValueFrom(
          this.http.post<LoginUserResponse>(url, authRequest)
        );
      } else {
        const url = `${config.authorizationApiUrl}/api/v1/Auth/Token`;
        // console.log('PerformAuthentication: Chamando endpoint padrão:', url);
        return await firstValueFrom(
          this.http.post<AuthResponse>(url, authRequest)
        );
      }
    } catch (error) {
      console.error('PerformAuthentication: Erro na autenticação:', error);
      throw new Error('Credenciais inválidas ou erro de autenticação.');
    }
  }

  private storeTokenData(authData: AuthResponse | LoginUserResponse, serviceName?: string): void {
    const { token, refreshToken, expiryDate } = authData.data;
    
    this.secureStorage.setItem(this.TOKEN_KEY, token);
    this.secureStorage.setItem(this.REFRESH_TOKEN_KEY, refreshToken);
    this.secureStorage.setItem(this.EXPIRY_KEY, expiryDate);
    
    if (serviceName) {
      this.secureStorage.setItem(this.SERVICE_KEY, serviceName);
    }
    
    this.startTokenRefreshTimer();
  }

  getToken(): string | null {
    return this.secureStorage.getItem(this.TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return this.secureStorage.getItem(this.REFRESH_TOKEN_KEY);
  }

  getServiceName(): string | null {
    return this.secureStorage.getItem(this.SERVICE_KEY);
  }

  isTokenExpired(): boolean {
    return this.secureStorage.isTokenExpired();
  }

  logout(): void {
    this.stopTokenRefreshTimer();
    this.secureStorage.clear();
    this.themeService.resetToDefaultTheme();
    this.isAuthenticatedSubject.next(false);
  }

  private checkStoredToken(): void {
    const token = this.getToken();
    const isValid = token && !this.isTokenExpired();
    
    this.isAuthenticatedSubject.next(!!isValid);
    
    if (!isValid && token) {
      this.logout();
    } else if (isValid) {
      this.startTokenRefreshTimer();
    }
  }

  private handleAuthError(error: any): Error {
    if (error instanceof HttpErrorResponse) {
      switch (error.status) {
        case 401:
          return new Error('Credenciais inválidas. Verifique usuário e senha.');
        case 404:
          return new Error('Serviço não encontrado. Verifique o código do serviço.');
        case 500:
          return new Error('Erro interno do servidor. Tente novamente mais tarde.');
        default:
          return new Error('Erro de conexão. Verifique sua internet e tente novamente.');
      }
    }
    
    return error instanceof Error ? error : new Error('Erro desconhecido durante a autenticação.');
  }

  private isRefreshing = false;
  
  async refreshAuthToken(): Promise<boolean> {
    if (this.isRefreshing) {
      return false;
    }
    
    const currentToken = this.getToken();
    const refreshToken = this.getRefreshToken();
    
    if (!currentToken || !refreshToken) {
      return false;
    }

    this.isRefreshing = true;
    
    try {
      const config = this.configService.getConfig();
      const url = `${config.authorizationApiUrl}/api/v1/Auth/RefreshToken`;
      
      const requestBody = {
        token: currentToken,
        refreshToken: refreshToken
      };
      
      const response = await firstValueFrom(
        this.http.post<AuthResponse>(url, requestBody)
      );

      this.storeTokenDataWithoutTimer(response);
      this.isAuthenticatedSubject.next(true);
      this.startTokenRefreshTimer();
      
      return true;
      
    } catch (error) {
      console.error('Token refresh failed:', error);
      this.logout();
      return false;
    } finally {
      this.isRefreshing = false;
    }
  }
  
  private storeTokenDataWithoutTimer(authData: AuthResponse | LoginUserResponse, serviceName?: string): void {
    const { token, refreshToken, expiryDate } = authData.data;
    
    this.secureStorage.setItem(this.TOKEN_KEY, token);
    this.secureStorage.setItem(this.REFRESH_TOKEN_KEY, refreshToken);
    this.secureStorage.setItem(this.EXPIRY_KEY, expiryDate);
    
    if (serviceName) {
      this.secureStorage.setItem(this.SERVICE_KEY, serviceName);
    }
  }

  private startTokenRefreshTimer(): void {
    this.stopTokenRefreshTimer();
    
    const tokenExpiry = this.secureStorage.getTokenExpiry();
    if (!tokenExpiry) return;
    
    const now = new Date().getTime();
    const expiryTime = tokenExpiry.getTime();
    const refreshTime = expiryTime - (10 * 60 * 1000);
    const timeUntilRefresh = refreshTime - now;
    const daysUntilExpiry = Math.round(timeUntilRefresh / (1000 * 60 * 60 * 24));
    
    // Não configura timer para tokens com mais de 1 dia de validade
    if (daysUntilExpiry > 1) {
      return;
    }
    
    // Só configura timer se faltam mais de 1 minuto para o refresh
    if (timeUntilRefresh > 60000 && timeUntilRefresh < (24 * 60 * 60 * 1000)) {
      this.refreshTimer = timer(timeUntilRefresh).subscribe(async () => {
        await this.refreshAuthToken();
      });
    }
  }

  private stopTokenRefreshTimer(): void {
    if (this.refreshTimer) {
      this.refreshTimer.unsubscribe();
      this.refreshTimer = undefined;
    }
  }

  ngOnDestroy(): void {
    this.stopTokenRefreshTimer();
  }
}