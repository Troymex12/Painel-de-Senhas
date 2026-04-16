import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError, from, switchMap, catchError } from 'rxjs';
import { AuthService } from '@services/auth.service';
import { Router } from '@angular/router';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    return from(this.addAuthHeaders(request)).pipe(
      switchMap(authRequest => next.handle(authRequest)),
      catchError((error: HttpErrorResponse) => this.handleError(error, request, next))
    );
  }

  private async addAuthHeaders(request: HttpRequest<any>): Promise<HttpRequest<any>> {
    let authRequest = request;

    const token = this.authService.getToken();
    if (token && !this.authService.isTokenExpired()) {
      authRequest = request.clone({
        setHeaders: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
    }


    return authRequest;
  }

  private handleError(
    error: HttpErrorResponse,
    originalRequest: HttpRequest<any>,
    next: HttpHandler
  ): Observable<HttpEvent<any>> {
    
    if (error.status === 401 && 
        !originalRequest.url.includes('/login') && 
        !originalRequest.url.includes('/Auth/Token') &&
        !originalRequest.url.includes('/RefreshToken')) {
      
      return from(this.authService.refreshAuthToken()).pipe(
        switchMap((success: boolean) => {
          if (success) {
            return from(this.addAuthHeaders(originalRequest)).pipe(
              switchMap(authRequest => next.handle(authRequest))
            );
          } else {
            this.router.navigate(['/login']);
            return throwError(() => error);
          }
        }),
        catchError(() => {
          this.router.navigate(['/login']);
          return throwError(() => error);
        })
      );
    }


    return throwError(() => error);
  }

}