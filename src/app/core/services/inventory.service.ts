// Copyright © Erickson Lopez. MIT License.
import { inject, Injectable, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { BatchKardexCommand, ReceiveStockCommand } from '../models/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class InventoryService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/inventory`;

  readonly isProcessing = signal(false);
  readonly lastBatchCount = signal<number>(0);

  receiveStock(command: ReceiveStockCommand, tenantId = 'tenant-enterprise-01'): Observable<void> {
    this.isProcessing.set(true);
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'X-Tenant-ID': tenantId
    });

    return this.http.post<void>(`${this.base}/receive`, command, { headers }).pipe(
      tap({
        next: () => this.isProcessing.set(false),
        error: () => this.isProcessing.set(false)
      })
    );
  }

  batchKardex(command: BatchKardexCommand, tenantId = 'tenant-enterprise-01'): Observable<number> {
    this.isProcessing.set(true);
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'X-Tenant-ID': tenantId
    });

    return this.http.post<number>(`${this.base}/batch-kardex`, command, { headers }).pipe(
      tap({
        next: (count) => {
          this.lastBatchCount.set(count);
          this.isProcessing.set(false);
        },
        error: () => this.isProcessing.set(false)
      })
    );
  }
}
