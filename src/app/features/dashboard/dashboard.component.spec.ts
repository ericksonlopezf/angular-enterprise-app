// Copyright © Erickson Lopez. MIT License.
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { DashboardComponent } from './dashboard.component';
import { ProductService } from '../../core/services/product.service';
import { ToastService } from '../../core/services/toast.service';

describe('DashboardComponent', () => {
  let productServiceStub: {
    getAll: ReturnType<typeof vi.fn>;
  };
  let toastServiceStub: {
    error: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    productServiceStub = {
      getAll: vi.fn()
    };

    toastServiceStub = {
      error: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideRouter([]),
        { provide: ProductService, useValue: productServiceStub },
        { provide: ToastService, useValue: toastServiceStub }
      ]
    }).compileComponents();
  });

  it('should populate KPI counts when products load', () => {
    productServiceStub.getAll.mockReturnValue(
      of({
        items: [
          { id: '1', name: 'A', description: 'D1', price: 10, stockQuantity: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z' },
          { id: '2', name: 'B', description: 'D2', price: 20, stockQuantity: 5, isActive: true, createdAt: '2026-01-01T00:00:00Z' },
          { id: '3', name: 'C', description: 'D3', price: 30, stockQuantity: 50, isActive: true, createdAt: '2026-01-01T00:00:00Z' }
        ],
        totalCount: 3,
        page: 1,
        pageSize: 50,
        totalPages: 1,
        hasPreviousPage: false,
        hasNextPage: false
      })
    );

    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;

    expect(component.productCount()).toBe(3);
    expect(component.outOfStockCount()).toBe(1);
    expect(component.lowStockCount()).toBe(1);
    expect(component.recentProducts()).toHaveLength(3);
    expect(toastServiceStub.error).not.toHaveBeenCalled();
  });

  it('should display an error toast when loading dashboard products fails', () => {
    productServiceStub.getAll.mockReturnValue(
      throwError(() => ({
        status: 500,
        error: { title: 'Internal Server Error', status: 500, detail: 'PostgreSQL unavailable.' }
      }))
    );

    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    expect(toastServiceStub.error).toHaveBeenCalledWith('Failed to load dashboard', 'PostgreSQL unavailable.');
  });
});
