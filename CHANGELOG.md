# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.0.0] - 2026-12-29

### Breaking Changes

- **BC-001: Renamed `PagedList<T>.pageNumber` to `PagedList<T>.page` and Aligned Pagination Payload with `dotnet-enterprise-api` `2.0.0`**
  - **Component**: `PagedList<T>` (`src/app/core/models/models.ts:132-142`) and `mockInterceptor` (`src/app/core/interceptors/mock.interceptor.ts:76-87`)
  - **Previous State**: `PagedList<T>` declared `pageNumber: number`, and `mockInterceptor` emitted `{ items, totalCount, pageNumber: 1, pageSize: 10, totalPages, hasPreviousPage, hasNextPage }` for `GET /products`.
  - **Current State**: Renamed `pageNumber` to `page: number`, added optional hypermedia navigation links (`nextPageUrl?: string`, `previousPageUrl?: string`) to `PagedList<T>`, and updated `mockInterceptor` to emit `page` matching `EricksonLopez.Pagination.AspNetCore.PagedResponse<T>` returned by `dotnet-enterprise-api` `2.0.0`.
  - **Impact**: Compile-time TypeScript error (`TS2339`) for components, services, or unit tests reading `paged.pageNumber`, and runtime deserialization mismatch for mock or live API consumers expecting `pageNumber` in `GET /api/products` JSON responses.
  - **Migration**: Replace references to `paged.pageNumber` with `paged.page`, update test fixtures and API mocks to emit `page`, and optionally read `nextPageUrl` / `previousPageUrl`.
    ```typescript
    // Before (1.0.0 SharedKernel PagedList contract)
    import { PagedList, Product } from '../models/models';

    const paged: PagedList<Product> = {
      items: [],
      totalCount: 42,
      pageNumber: 2,
      pageSize: 10,
      totalPages: 5,
      hasPreviousPage: true,
      hasNextPage: true
    };
    const current = paged.pageNumber;

    // After (2.0.0 EricksonLopez.Pagination.AspNetCore PagedResponse contract)
    import { PagedList, Product } from '../models/models';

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
    const current = paged.page;
    ```

### Added
- Added multi-tenant (`X-Tenant-ID`) and idempotent (`X-Idempotency-Key`) API client services: `OrderService` (`src/app/core/services/order.service.ts`), `InventoryService` (`src/app/core/services/inventory.service.ts`), and `TenantService` (`src/app/core/services/tenant.service.ts`), along with corresponding request/response DTO interfaces in `src/app/core/models/models.ts`.
- Added `extractApiErrorMessage` helper (`src/app/core/models/error-utils.ts`) supporting RFC 9457 `ProblemDetails`, `HttpValidationProblemDetails` field error aggregation, and plain-string `404`/`409` error bodies.
- Added full CRUD and stock mock handlers (`GET /products/:id`, `POST /products`, `PUT /products/:id`, `POST /products/:id/stock`) plus search/page filtering in `mockInterceptor` (`src/app/core/interceptors/mock.interceptor.ts`).
- Added Vitest interceptor and contract test suites (`src/app/core/interceptors/http.interceptors.spec.ts` and `src/app/core/services/reference-api.test.ts`), `vitest.config.ts`, and `placeholder.html` for Cloudflare Pages deployment.

### Changed
- Migrated design system from Tailwind CSS `v3.4.19` (`tailwind.config.js` + `autoprefixer`) to **Tailwind CSS `v4`** (`tailwindcss@^4.3.5` + `@tailwindcss/postcss@^4.3.5` via `.postcssrc.json`), adopting CSS-first `@import "tailwindcss"`, `@custom-variant dark`, `@theme` tokens, and `bg-linear-to-*` / `shadow-xs` v4 utilities in `src/styles.css` and `layout.component.html`.
- Updated `errorInterceptor` (`src/app/core/interceptors/http.interceptors.ts`) to delegate message extraction to `extractApiErrorMessage` and re-export it.
- Extended `ApiError` (`src/app/core/models/models.ts`) with optional RFC 9457 `type`, `instance`, and `traceId` fields.
- Standardized MIT copyright headers and clean UTF-8 encoding across `src/` TypeScript modules.

### Fixed
- Updated `jwtInterceptor` (`src/app/core/interceptors/http.interceptors.ts`) to skip attaching stale `Bearer` tokens on `/auth/refresh` requests and guard concurrent refresh retries against null access tokens.
- Replaced non-English placeholder URL in `src/environments/environment.prod.ts` (`https://api.example.com/api`).

## [1.0.0] - 2026-07-16

### Added
- Angular 22 SPA with standalone components and new control flow (`@if`, `@for`)
- Angular Signals state management (AuthService, ProductService, ToastService)
- JWT authentication with refresh token rotation (jwtInterceptor)
- Functional guards (authGuard, adminGuard, guestGuard)
- Product CRUD with paginated table, search, and create modal
- Dashboard with KPI stats and recent products mini-table
- Tailwind CSS v3.4.19 design system (dark theme, glassmorphism, animations)
- Prettier + EditorConfig code formatting
- GitHub Actions CI (build + type check)

[Unreleased]: https://github.com/ericksonlopezf/angular-enterprise-app/compare/v2.0.0...HEAD
[2.0.0]: https://github.com/ericksonlopezf/angular-enterprise-app/compare/v1.0.0...v2.0.0
[1.0.0]: https://github.com/ericksonlopezf/angular-enterprise-app/releases/tag/v1.0.0
