// Copyright © Erickson Lopez. MIT License.
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: UserInfo;
}

export interface UserInfo {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  stockQuantity: number;
  isActive: boolean;
  createdAt: string;
}

export interface CreateProductRequest {
  name: string;
  description: string;
  price: number;
  initialStock: number;
}

export interface UpdateProductRequest {
  name: string;
  description: string;
  price: number;
}

export interface AdjustStockRequest {
  quantity: number;
}

export interface CreateOrderLineItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  currency: string;
}

export interface CreateOrderCommand {
  customerId: string;
  items: CreateOrderLineItem[];
}

export interface CreateOrderResultDto {
  orderId: string;
  customerId: string;
  totalAmount: number;
  currency: string;
  status: string;
}

export interface OrderDetailsDto {
  id: string;
  tenantId: string;
  customerId: string;
  status: string;
  totalAmount: number;
  currency: string;
  createdAt: string;
  lines: OrderLineDto[];
}

export interface OrderLineDto {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  currency: string;
}

export interface ReceiveStockCommand {
  productId: string;
  warehouseCode: string;
  quantity: number;
}

export interface KardexMovementInput {
  productId: string;
  warehouseCode: string;
  movementType: string;
  quantity: number;
}

export interface BatchKardexCommand {
  movements: KardexMovementInput[];
}

export interface CurrentTenantResponse {
  tenantId: string;
  isActive: boolean;
  timestampUtc: string;
}

export interface PagedList<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  nextPageUrl?: string;
  previousPageUrl?: string;
}

export interface PaginationParams {
  page?: number;
  pageSize?: number;
  search?: string;
}

export interface ApiError {
  type?: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  traceId?: string;
  errors?: Record<string, string[]>;
}
