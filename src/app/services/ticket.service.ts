import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, firstValueFrom, interval, Subject, takeUntil } from 'rxjs';
import { ConfigService } from './config.service';
import { AuthService } from './auth.service';
import { Ticket, CurrentTicketResponse, LatestCallsResponse, PollingResponse } from '@models/ticket.models';

@Injectable({
  providedIn: 'root'
})
export class TicketService {
  private destroy$ = new Subject<void>();
  private pollingInterval = 3000; // 3 seconds (reduzido para maior fluidez)

  constructor(
    private http: HttpClient,
    private configService: ConfigService,
    private authService: AuthService
  ) { }

  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    return new HttpHeaders({ 'Authorization': `Bearer ${token}` });
  }

  async getCurrentTicket(departmentId: number): Promise<Ticket | null> {
    const config = this.configService.getConfig();
    const headers = this.getHeaders();
    const url = `${config.painelResultMdApiUrl}/api/v1/tickets/current/${departmentId}`;
    const response = await firstValueFrom(this.http.get<CurrentTicketResponse>(url, { headers }));
    return response.data;
  }

  async getLatestCalls(departmentId: number): Promise<Ticket[]> {
    const config = this.configService.getConfig();
    const headers = this.getHeaders();
    const url = `${config.painelResultMdApiUrl}/api/v1/tickets/latest-calls/${departmentId}`;
    const response = await firstValueFrom(this.http.get<LatestCallsResponse>(url, { headers }));
    return response.data;
  }

  startPolling(departmentId: number): Observable<PollingResponse> {
    return new Observable(observer => {
      const pollData = async () => {
        try {
          const [current, latest] = await Promise.all([
            this.getCurrentTicket(departmentId),
            this.getLatestCalls(departmentId)
          ]);
          observer.next({ current, latest, status: 'success' });
        } catch (error) {
          console.error('Polling error:', error);
          observer.next({ current: null, latest: [], status: 'error' });
        }
      };

      // Initial call
      pollData();

      // Set up polling interval
      const polling = interval(this.pollingInterval)
        .pipe(takeUntil(this.destroy$))
        .subscribe(() => pollData());

      return () => {
        polling.unsubscribe();
      };
    });
  }

  stopPolling(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.destroy$ = new Subject<void>();
  }

  ngOnDestroy(): void {
    this.stopPolling();
  }
}