// Copyright © Erickson Lopez. MIT License.
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ProductsListComponent } from './products-list.component';
import { ProductService } from '../../../core/services/product.service';
import { ToastService } from '../../../core/services/toast.service';

describe('ProductsListComponent', () => {
  let productServiceStub: {
    getAll: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
  };
  let toastServiceStub: {
    success: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    productServiceStub = {
      getAll: vi.fn().mockReturnValue(
        of({
          items: [],
          totalCount: 0,
          page: 1,
          pageSize: 20,
          totalPages: 0,
          hasPreviousPage: false,
          hasNextPage: false
        })
      ),
      create: vi.fn()
    };

    toastServiceStub = {
      success: vi.fn(),
      error: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [ProductsListComponent],
      providers: [
        provideRouter([]),
        { provide: ProductService, useValue: productServiceStub },
        { provide: ToastService, useValue: toastServiceStub }
      ]
    }).compileComponents();
  });

  it('should enforce backend-aligned validators on createForm', () => {
    const fixture = TestBed.createComponent(ProductsListComponent);
    const component = fixture.componentInstance;

    expect(component.createForm.invalid).toBe(true);
    expect(component.createForm.controls.name.hasError('required')).toBe(true);
    expect(component.createForm.controls.price.hasError('required')).toBe(true);

    component.createForm.patchValue({
      name: 'A'.repeat(201),
      price: 0,
      initialStock: -1
    });

    expect(component.createForm.controls.name.hasError('maxlength')).toBe(true);
    expect(component.createForm.controls.price.hasError('min')).toBe(true);
    expect(component.createForm.controls.initialStock.hasError('min')).toBe(true);

    component.submitCreate();
    expect(productServiceStub.create).not.toHaveBeenCalled();

    component.createForm.patchValue({
      name: 'Industrial Sensor',
      description: 'Telemetry probe',
      price: 49.99,
      initialStock: 10
    });

    expect(component.createForm.valid).toBe(true);
  });

  it('should surface an error toast when loading products fails', () => {
    productServiceStub.getAll.mockReturnValue(
      throwError(() => ({ status: 500, userMessage: 'Database unavailable' }))
    );

    const fixture = TestBed.createComponent(ProductsListComponent);
    fixture.detectChanges();

    expect(toastServiceStub.error).toHaveBeenCalledWith('Failed to load products', 'Database unavailable');
  });
});
