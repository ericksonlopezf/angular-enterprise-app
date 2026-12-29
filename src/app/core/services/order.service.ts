// Copyright © Erickson Lopez. MIT License.
import { inject, Injectable, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { CreateOrderCommand, CreateOrderResultDto, OrderDetailsDto } from '../models/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/orders`;

  readonly isLoading = signal(false);
  readonly isSubmitting = signal(false);
  readonly lastCreatedOrder = signal<CreateOrderResultDto | null>(null);

  createOrder(command: CreateOrderCommand, idempotencyKey?: string, tenantId = 'tenant-enterprise-01'): Observable<CreateOrderResultDto> {
    this.isSubmitting.set(true);

    let headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'X-Tenant-ID': tenantId
    });

    if (idempotencyKey) {
      headers = headers.set('X-Idempotency-Key', idempotencyKey);
    }

    return this.http.post<CreateOrderResultDto>(this.base, command, { headers }).pipe(
      tap({
        next: (order) => {
          this.lastCreatedOrder.set(order);
          this.isSubmitting.set(false);
        },
        error: () => this.isSubmitting.set(false)
      })
    );
  }

  getOrderById(id: string, tenantId = 'tenant-enterprise-01'): Observable<OrderDetailsDto> {
    this.isLoading.set(true);
    const headers = new HttpHeaders({ 'X-Tenant-ID': tenantId });

    return this.http.get<OrderDetailsDto>(`${this.base}/${id}`, { headers }).pipe(
      tap({
        next: () => this.isLoading.set(false),
        error: () => this.isLoading.set(false)
      })
    );
  }
}
