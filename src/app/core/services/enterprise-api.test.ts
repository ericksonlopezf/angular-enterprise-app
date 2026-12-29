// Copyright © Erickson Lopez. MIT License.
import { describe, it, expect } from 'vitest';
import {
  ApiError,
  BatchKardexCommand,
  CreateOrderCommand,
  CreateProductRequest,
  PagedList,
  Product
} from '../models/models';
import { extractApiErrorMessage } from '../models/error-utils';

describe('Frontend Model Contracts & DTOs', () => {
  it('should construct valid CreateProductRequest and Product matching dotnet-enterprise-api ProductDto', () => {
    const request: CreateProductRequest = {
      name: 'Enterprise Cloud License',
      description: 'Annual enterprise subscription',
      price: 499.99,
      initialStock: 25
    };

    const dto: Product = {
      id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
      name: request.name,
      description: request.description,
      price: request.price,
      stockQuantity: request.initialStock,
      isActive: true,
      createdAt: '2026-12-19T00:00:00Z'
    };

    expect(dto.name).toBe('Enterprise Cloud License');
    expect(dto.stockQuantity).toBe(25);
    expect(dto.isActive).toBe(true);
  });

  it('should align PagedList<Product> with EricksonLopez.Pagination.AspNetCore PagedResponse<T>', () => {
    const paged: PagedList<Product> = {
      items: [],
      totalCount: 42,
      page: 2,
      pageSize: 10,
      totalPages: 5,
      hasPreviousPage: true,
      hasNextPage: true,
      nextPageUrl: '/api/products?pageSize=10&page=3',
      previousPageUrl: '/api/products?pageSize=10&page=1'
    };

    expect(paged.page).toBe(2);
    expect(paged.totalPages).toBe(5);
    expect(paged.hasPreviousPage).toBe(true);
    expect(paged.hasNextPage).toBe(true);
    expect(paged.nextPageUrl).toBe('/api/products?pageSize=10&page=3');
  });

  it('should parse RFC 9457 ProblemDetails and HttpValidationProblemDetails responses', () => {
    const problem: ApiError = {
      title: 'One or more validation errors occurred.',
      status: 400,
      errors: {
        Price: ['Price must be greater than zero.']
      }
    };

    const validationHttpError = {
      status: 400,
      error: problem
    };

    expect(extractApiErrorMessage(validationHttpError)).toBe('Price must be greater than zero.');

    const notFoundHttpError = {
      status: 404,
      error: "Product '3fa85f64-5717-4562-b3fc-2c963f66afa6' was not found."
    };

    expect(extractApiErrorMessage(notFoundHttpError)).toBe(
      "Product '3fa85f64-5717-4562-b3fc-2c963f66afa6' was not found."
    );

    const serverProblemError = {
      status: 500,
      error: { title: 'Internal Server Error', status: 500, detail: 'Database connection unavailable.' }
    };

    expect(extractApiErrorMessage(serverProblemError)).toBe('Database connection unavailable.');
  });

  it('should construct CreateOrderCommand and BatchKardexCommand cleanly', () => {
    const order: CreateOrderCommand = {
      customerId: 'cust-12345',
      items: [
        {
          productId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          productName: 'Enterprise Cloud License',
          quantity: 2,
          unitPrice: 499.99,
          currency: 'USD'
        }
      ]
    };

    const batch: BatchKardexCommand = {
      movements: [
        {
          productId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          warehouseCode: 'WH-01',
          movementType: 'Receive',
          quantity: 50
        }
      ]
    };

    expect(order.items).toHaveLength(1);
    expect(batch.movements[0].movementType).toBe('Receive');
  });
});
