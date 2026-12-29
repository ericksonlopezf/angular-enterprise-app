// Copyright © Erickson Lopez. MIT License.
import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';
import { AuthService } from '../auth/auth.service';
import { ProductService } from '../services/product.service';
import { errorInterceptor, jwtInterceptor } from './http.interceptors';
import { environment } from '../../../environments/environment';

describe('HTTP Interceptors & ProductService Contract', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let productService: ProductService;
  let authStub: {
    getAccessToken: ReturnType<typeof vi.fn>;
    refreshToken: ReturnType<typeof vi.fn>;
    setRefreshing: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    authStub = {
      getAccessToken: vi.fn().mockReturnValue('jwt-token-123'),
      refreshToken: vi.fn(),
      setRefreshing: vi.fn(),
      logout: vi.fn()
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([jwtInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authStub },
        { provide: Router, useValue: { navigate: vi.fn() } }
      ]
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    productService = TestBed.inject(ProductService);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should attach Bearer token to /api/products POST requests', () => {
    productService.create({
      name: 'Enterprise License',
      description: 'Annual plan',
      price: 199,
      initialStock: 10
    }).subscribe(id => {
      expect(id).toBe('3fa85f64-5717-4562-b3fc-2c963f66afa6');
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/products`);
    expect(req.request.method).toBe('POST');
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-token-123');
    req.flush('3fa85f64-5717-4562-b3fc-2c963f66afa6');
  });

  it('should not attach Bearer token to /auth/refresh requests', () => {
    http.post(`${environment.apiUrl}/auth/refresh`, { refreshToken: 'r1' }).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/refresh`);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({ accessToken: 'new', refreshToken: 'r2', expiresIn: 3600, user: null });
  });

  it('should surface ValidationProblem errors from dotnet-enterprise-api', () => {
    let capturedMessage = '';

    productService.create({
      name: '',
      description: 'Test',
      price: -5,
      initialStock: 0
    }).subscribe({
      error: (err: { userMessage: string }) => {
        capturedMessage = err.userMessage;
      }
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/products`);
    req.flush(
      {
        title: 'One or more validation errors occurred.',
        status: 400,
        errors: {
          Name: ['Name is required.'],
          Price: ['Price must be greater than zero.']
        }
      },
      { status: 400, statusText: 'Bad Request' }
    );

    expect(capturedMessage).toBe('Name is required. Price must be greater than zero.');
  });

  it('should surface plain-string NotFound errors from dotnet-enterprise-api', () => {
    let capturedMessage = '';

    productService.getById('3fa85f64-5717-4562-b3fc-2c963f66afa6').subscribe({
      error: (err: { userMessage: string }) => {
        capturedMessage = err.userMessage;
      }
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/products/3fa85f64-5717-4562-b3fc-2c963f66afa6`);
    req.flush("Product '3fa85f64-5717-4562-b3fc-2c963f66afa6' was not found.", {
      status: 404,
      statusText: 'Not Found'
    });

    expect(capturedMessage).toBe("Product '3fa85f64-5717-4562-b3fc-2c963f66afa6' was not found.");
  });

  it('should send pagination and search query params matching GetProductsPagedQuery', () => {
    productService.getAll({ page: 2, pageSize: 25, search: 'cloud' }).subscribe();

    const req = httpMock.expectOne(
      r => r.url === `${environment.apiUrl}/products`
        && r.params.get('page') === '2'
        && r.params.get('pageSize') === '25'
        && r.params.get('search') === 'cloud'
    );
    expect(req.request.method).toBe('GET');
    req.flush({
      items: [],
      totalCount: 0,
      page: 2,
      pageSize: 25,
      totalPages: 0,
      hasPreviousPage: true,
      hasNextPage: false
    });
  });
});
