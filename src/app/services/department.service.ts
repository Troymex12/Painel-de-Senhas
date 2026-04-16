import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, firstValueFrom } from 'rxjs';
import { ConfigService } from './config.service';
import { AuthService } from './auth.service';
import { Department, DepartmentsResponse } from '@models/department.models';

@Injectable({
  providedIn: 'root'
})
export class DepartmentService {

  constructor(
    private http: HttpClient,
    private configService: ConfigService,
    private authService: AuthService
  ) { }

  async getDepartments(): Promise<Department[]> {
    const config = this.configService.getConfig();
    const token = this.authService.getToken();
    
    if (!token) {
      throw new Error('Token de autenticação não encontrado');
    }

    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    });

    const url = `${config.painelResultMdApiUrl}/api/v1/departments`;

    try {
      const response = await firstValueFrom(
        this.http.get<DepartmentsResponse>(url, { headers })
      );
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar setores:', error);
      throw new Error('Erro ao carregar a lista de setores. Tente novamente.');
    }
  }
}