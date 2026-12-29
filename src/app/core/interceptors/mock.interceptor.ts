// Copyright © Erickson Lopez. MIT License.
import { HttpEvent, HttpHandlerFn, HttpInterceptorFn, HttpRequest, HttpResponse, HttpErrorResponse } from '@angular/common/http';
import { Observable, delay, of, throwError } from 'rxjs';
import {
  AdjustStockRequest,
  CreateProductRequest,
  Product,
  UpdateProductRequest
} from '../models/models';

const MOCK_PRODUCTS: Product[] = [
  { id: '1', name: 'MacBook Pro 16"', description: 'M3 Max, 64GB RAM', price: 3499, stockQuantity: 15, isActive: true, createdAt: new Date().toISOString() },
  { id: '2', name: 'Herman Miller Aeron', description: 'Ergonomic office chair', price: 1200, stockQuantity: 5, isActive: true, createdAt: new Date().toISOString() },
  { id: '3', name: 'Logitech MX Master 3S', description: 'Wireless mouse', price: 99, stockQuantity: 150, isActive: true, createdAt: new Date().toISOString() },
  { id: '4', name: 'LG UltraFine 5K', description: '27-inch 5K monitor', price: 1299, stockQuantity: 8, isActive: true, createdAt: new Date().toISOString() },
  { id: '5', name: 'Keychron Q1 Pro', description: 'Mechanical keyboard', price: 199, stockQuantity: 0, isActive: false, createdAt: new Date().toISOString() },
];

export const mockInterceptor: HttpInterceptorFn = (req: HttpRequest<unknown>, next: HttpHandlerFn): Observable<HttpEvent<unknown>> => {
  const url = req.url;

  if (url.endsWith('/auth/login') && req.method === 'POST') {
    const body = req.body as { email?: string; password?: string };
    if (body.email === 'admin@test.com' && body.password === 'password') {
      return of(new HttpResponse({
        status: 200,
        body: {
          accessToken: 'mock-jwt-token-abc123',
          refreshToken: 'mock-refresh-token-xyz789',
          expiresIn: 3600,
          user: {
            id: 'u1',
            email: 'admin@test.com',
            firstName: 'Admin',
            lastName: 'User',
            roles: ['Admin']
          }
        }
      })).pipe(delay(800));
    }
    return throwError(() => new HttpErrorResponse({
      status: 401,
      error: { detail: 'Invalid credentials' }
    })).pipe(delay(800));
  }

  const productIdMatch = url.match(/\/products\/([^/?#]+)$/);
  if (productIdMatch && req.method === 'GET') {
    const id = decodeURIComponent(productIdMatch[1]);
    const product = MOCK_PRODUCTS.find(p => p.id === id);
    if (!product) {
      return throwError(() => new HttpErrorResponse({
        status: 404,
        error: `Product '${id}' was not found.`
      })).pipe(delay(200));
    }
    return of(new HttpResponse({ status: 200, body: product })).pipe(delay(200));
  }

  if (/\/products(?:\?.*)?$/.test(url) && req.method === 'GET') {
    const search = req.params.get('search')?.trim().toLowerCase();
    const filtered = search
      ? MOCK_PRODUCTS.filter(
          p => p.name.toLowerCase().includes(search) || p.description.toLowerCase().includes(search)
        )
      : MOCK_PRODUCTS;
    const page = Number(req.params.get('page') ?? 1);
    const pageSize = Number(req.params.get('pageSize') ?? 20);
    const totalCount = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const pagedItems = filtered.slice((page - 1) * pageSize, page * pageSize);

    return of(new HttpResponse({
      status: 200,
      body: {
        items: pagedItems,
        totalCount,
        page,
        pageSize,
        totalPages,
        hasPreviousPage: page > 1,
        hasNextPage: page < totalPages
      }
    })).pipe(delay(500));
  }

  if (/\/products$/.test(url) && req.method === 'POST') {
    const body = req.body as CreateProductRequest;
    const id = crypto.randomUUID();
    MOCK_PRODUCTS.unshift({
      id,
      name: body.name,
      description: body.description,
      price: body.price,
      stockQuantity: body.initialStock,
      isActive: true,
      createdAt: new Date().toISOString()
    });
    return of(new HttpResponse({ status: 201, body: id })).pipe(delay(300));
  }

  if (productIdMatch && req.method === 'PUT') {
    const id = decodeURIComponent(productIdMatch[1]);
    const body = req.body as UpdateProductRequest;
    const product = MOCK_PRODUCTS.find(p => p.id === id);
    if (!product) {
      return throwError(() => new HttpErrorResponse({
        status: 404,
        error: `Product '${id}' was not found.`
      })).pipe(delay(200));
    }
    product.name = body.name;
    product.description = body.description;
    product.price = body.price;
    return of(new HttpResponse({ status: 204, body: null })).pipe(delay(200));
  }

  const stockMatch = url.match(/\/products\/([^/?#]+)\/stock$/);
  if (stockMatch && req.method === 'POST') {
    const id = decodeURIComponent(stockMatch[1]);
    const body = req.body as AdjustStockRequest;
    const product = MOCK_PRODUCTS.find(p => p.id === id);
    if (!product) {
      return throwError(() => new HttpErrorResponse({
        status: 404,
        error: `Product '${id}' was not found.`
      })).pipe(delay(200));
    }
    product.stockQuantity += body.quantity;
    return of(new HttpResponse({ status: 204, body: null })).pipe(delay(200));
  }

  if (url.includes('/stats') && req.method === 'GET') {
    return of(new HttpResponse({
      status: 200,
      body: {
        totalProducts: 124,
        lowStockItems: 3,
        totalValue: 45200.50
      }
    })).pipe(delay(500));
  }

  return next(req);
};
