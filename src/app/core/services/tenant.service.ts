// Copyright © Erickson Lopez. MIT License.
import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { CurrentTenantResponse } from '../models/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class TenantService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/tenants`;

  readonly activeTenantId = signal<string>('tenant-enterprise-01');
  readonly tenantInfo = signal<CurrentTenantResponse | null>(null);

  setTenant(tenantId: string): void {
    if (tenantId && tenantId.trim().length > 0) {
      this.activeTenantId.set(tenantId.trim());
    }
  }

  fetchCurrentTenant(): Observable<CurrentTenantResponse> {
    return this.http.get<CurrentTenantResponse>(`${this.base}/current`, {
      headers: { 'X-Tenant-ID': this.activeTenantId() }
    }).pipe(
      tap((info) => this.tenantInfo.set(info))
    );
  }
}
