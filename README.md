# angular-enterprise-app

[![CI](https://img.shields.io/github/actions/workflow/status/ericksonlopezf/angular-enterprise-app/ci.yml?branch=main&style=for-the-badge&logo=githubactions&logoColor=white&label=CI)](https://github.com/ericksonlopezf/angular-enterprise-app/actions/workflows/ci.yml)
[![Angular](https://img.shields.io/badge/Angular_22-DD0031?style=for-the-badge&logo=angular&logoColor=white)](https://angular.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript_6.0-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![RxJS](https://img.shields.io/badge/RxJS_7-B7178C?style=for-the-badge&logo=reactivex&logoColor=white)](https://rxjs.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4.3-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](https://github.com/ericksonlopezf/angular-enterprise-app/blob/main/LICENSE)

Enterprise-grade SPA reference application built with **Angular 22**, **TypeScript 6.0**, **Angular Signals**, **RxJS 7**, and **Tailwind CSS v4** (`@theme` CSS-first).

> **Companion Frontend** for [`dotnet-enterprise-api`](https://github.com/ericksonlopezf/dotnet-enterprise-api) (`.NET 10.0 LTS`, `v2.0.0`). Demonstrates Clean Architecture backend contract integration: JWT authentication with refresh rotation, paginated product CRUD, RFC 9457 `ProblemDetails` error handling, multi-tenant (`X-Tenant-ID`) and idempotency (`X-Idempotency-Key`) service contracts, and a dual-theme design system.

---

## Table of Contents

- [Architecture & Directory Tree](#architecture--directory-tree)
- [Key Patterns](#key-patterns)
- [Routes & Pages](#routes--pages)
- [Tech Stack](#tech-stack)
- [API Contract Parity & Mock Backend](#api-contract-parity--mock-backend)
- [Getting Started](#getting-started)
- [Design System](#design-system)
- [Documentation](#documentation)
- [Related Repositories](#related-repositories)
- [Governance & License](#governance--license)

---

## Architecture & Directory Tree

```text
src/
├── environments/
│   ├── environment.ts            ← Development config (apiUrl: localhost:5000/api, useMockBackend: true)
│   └── environment.prod.ts       ← Production config (apiUrl: https://api.example.com/api, useMockBackend: false)
├── styles.css                    ← Tailwind CSS v4 CSS-first (@import "tailwindcss", @custom-variant dark, @theme)
└── app/
    ├── app.config.ts             ← provideRouter(withComponentInputBinding()), provideHttpClient(withInterceptors(...))
    ├── app.routes.ts             ← Lazy-loaded root routes protected by guestGuard / authGuard
    ├── app.ts                    ← Root shell (<router-outlet /> + <app-toast />)
    ├── core/
    │   ├── auth/                 ← AuthService (Signals: user, isAuthenticated, isAdmin, displayName)
    │   ├── guards/               ← Functional guards: authGuard, adminGuard, guestGuard
    │   ├── interceptors/         ← jwtInterceptor, errorInterceptor, mockInterceptor (dev-only toggle)
    │   ├── models/               ← Contract DTOs (Product, PagedList<T>, Order/Inventory/Tenant, ApiError, error-utils)
    │   └── services/             ← ProductService, OrderService, InventoryService, TenantService, ThemeService, ToastService
    ├── features/
    │   ├── auth/
    │   │   ├── auth.routes.ts    ← /auth/login, /auth/register
    │   │   ├── login/            ← Reactive login form + password visibility toggle
    │   │   └── register/         ← Reactive registration form + password strength meter
    │   ├── dashboard/            ← KPI stat cards + recent products summary table
    │   └── products/
    │       ├── products.routes.ts← /products, /products/:id
    │       ├── list/             ← Paginated table, debounced RxJS search, create product modal
    │       └── detail/           ← Product edit form + stock adjustment form
    └── shared/
        └── components/
            ├── layout/           ← Authenticated sidebar + topbar shell with theme toggle
            └── toast/            ← Signal-driven toast notification container
```

For full architectural invariants, interceptor pipelines, and Mermaid diagrams, see [docs/architecture.md](https://github.com/ericksonlopezf/angular-enterprise-app/blob/main/docs/architecture.md).

---

## Key Patterns

### Signals vs. RxJS Separation

- **Angular Signals** govern synchronous UI and application state: `AuthService` (`user`, `isAuthenticated`, `isAdmin`, `displayName`), `ProductService` (`isLoading`, `isSaving`), `OrderService` (`isLoading`, `isSubmitting`, `lastCreatedOrder`), `InventoryService` (`isProcessing`, `lastBatchCount`), `TenantService` (`activeTenantId`, `tenantInfo`), `ThemeService` (`theme` + `effect()` synchronizing `.dark` class and `localStorage`), and `ToastService` (`toasts`).
- **RxJS 7** is reserved strictly for asynchronous HTTP streams (`HttpClient`), functional interceptor pipelines (`jwtInterceptor`, `errorInterceptor`, `mockInterceptor`), debounced search (`Subject` + `debounceTime(350)` + `distinctUntilChanged()` + `takeUntilDestroyed(this.destroyRef)`), and router navigation events (`NavigationEnd` + `takeUntilDestroyed(this.destroyRef)`).

### HTTP Interceptor Chain

```text
Request → jwtInterceptor (Bearer token, 401 refresh rotation)
       → errorInterceptor (extractApiErrorMessage for RFC 9457 / plain string)
       → mockInterceptor (registered only when environment.useMockBackend === true)
```

### Functional Route Guards & Control Flow

- Functional `CanActivateFn` guards (`authGuard`, `adminGuard`, `guestGuard`) use `inject()` and return `UrlTree` redirects cleanly without NgModules.
- Templates use Angular modern built-in control flow (`@if`, `@else if`, `@else`, `@for (...; track ...)`).

---

## Routes & Pages

| Route | Guard | Component | Description |
|---|---|---|---|
| `/` | — | Redirect | Redirects to `/dashboard` |
| `/auth/login` | `guestGuard` | `LoginComponent` | Email/password reactive form, password visibility toggle, theme toggle |
| `/auth/register` | `guestGuard` | `RegisterComponent` | Registration reactive form with real-time password strength indicator |
| `/dashboard` | `authGuard` | `DashboardComponent` | Product count, low-stock, out-of-stock KPIs, and recent products table |
| `/products` | `authGuard` | `ProductsListComponent` | Paginated product table (`page`, `pageSize`, `search`), create modal |
| `/products/:id` | `authGuard` | `ProductDetailComponent` | Route-bound `id`, product metadata, edit form, stock adjustment |
| `/**` | — | Redirect | Fallback wildcard redirecting to `/dashboard` |

---

## Tech Stack

| Technology | Version (`package.json`) | Role |
|---|---|---|
| Angular | `^22.0.0` | Standalone SPA framework, Signals, `@angular/build` (`^22.0.7`) |
| TypeScript | `~6.0.2` | Strict type system (`noImplicitOverride`, `noImplicitReturns`) |
| RxJS | `~7.8.0` | HTTP streams, interceptor pipelines, debounced search |
| Tailwind CSS | `^4.3.5` | CSS-first `@theme` design system via `@tailwindcss/postcss` (`^4.3.5`) & `.postcssrc.json` |
| Vitest | `^4.0.8` | Unit & contract tests (`@vitest/coverage-v8` + `jsdom`) |
| Prettier | `^3.8.1` | Code formatting (`.prettierrc` + `.editorconfig`) |

---

## API Contract Parity & Mock Backend

`angular-enterprise-app` aligns its DTO contracts in `src/app/core/models/models.ts` and `src/app/core/models/error-utils.ts` with `dotnet-enterprise-api` `v2.0.0`:

| Surface | Endpoint / Contract | `dotnet-enterprise-api` Status | `mockInterceptor` Status (`useMockBackend: true`) |
|---|---|---|---|
| Products Paged | `GET /api/products?page=&pageSize=&search=` | Implemented (`PagedResponse<ProductDto>` with `page`) | Implemented (in-memory filter + pagination using `page`) |
| Product Detail | `GET /api/products/{id}` | Implemented (`ProductDto` or `404` string) | Implemented (returns product or `404` string) |
| Create Product | `POST /api/products` | Implemented (`201 Created` GUID or `400 ValidationProblem`) | Implemented (`201 Created` UUID) |
| Update Product | `PUT /api/products/{id}` | Implemented (`204 No Content`) | Implemented (`204 No Content` or `404`) |
| Adjust Stock | `POST /api/products/{id}/stock` | Implemented (`204 No Content`) | Implemented (`204 No Content` or `404`) |
| Create Products Batch | `POST /api/products/batch` | Implemented (`201 Created` `IReadOnlyList<Guid>` via `UNNEST`, `1..1,000` items) | Not mocked (client parity contract) |
| Query Products Batch | `POST /api/products/batch/query` | Implemented (`200 OK` `IReadOnlyList<ProductDto>` via `UNNEST ... WITH ORDINALITY`, `1..1,000` IDs) | Not mocked (client parity contract) |
| Auth Login | `POST /api/auth/login` | Planned / external auth host (not mapped in `ProductEndpoints`) | Implemented (`admin@test.com` / `password` demo credentials) |
| Orders, Inventory, Tenants | `/api/orders`, `/api/inventory/*`, `/api/tenants/current` | Typed client services (`OrderService`, `InventoryService`, `TenantService`) with `X-Tenant-ID` & `X-Idempotency-Key` | Pass-through (tested via contract unit tests) |

> [!NOTE]
> `environment.ts` enables `useMockBackend: true` for standalone local evaluation without a running API server. `environment.prod.ts` disables `mockInterceptor` (`useMockBackend: false`) and targets the configured production `apiUrl`.

---

## Getting Started

```bash
# Install dependencies
npm install

# Start development server (http://localhost:4200, mock backend enabled by default)
npm start

# Run TypeScript type check
npx tsc --noEmit

# Run full Angular + Vitest test suite (8 files)
npx ng test --watch=false

# Run Vitest coverage suite (*.test.ts contract suite per vitest.config.ts)
npm run test:coverage

# Build production bundle (dist/angular-enterprise-app/browser)
npm run build
```

To connect against a live `dotnet-enterprise-api` instance on `http://localhost:5000/api`, set `useMockBackend: false` in `src/environments/environment.ts`.

---

## Design System

Configured via **Tailwind CSS v4** (`^4.3.5`) using `.postcssrc.json` (`@tailwindcss/postcss`) and CSS-first configuration in `src/styles.css` (`@import "tailwindcss";`, `@custom-variant dark (&:where(.dark, .dark *));`, and `@theme { ... }`):

- **Tokens (`@theme` & `.dark`)**: CSS-first theme tokens (`--font-sans`, `--color-primary-50..900`, light `--color-surface-50..950`) with runtime `.dark` surface overrides (`rgb(10 10 18)` dark canvas) compatible with Tailwind v4 `color-mix()` opacity modifiers.
- **Component Classes (`@layer components`)**: `.glass-card`, `.glass-card-hover`, `.btn-primary`, `.btn-secondary`, `.btn-danger`, `.btn-icon`, `.input-field`, `.input-label`, `.badge-*`, `.table-header`, `.table-cell`, `.table-row`, `.stat-card`, `.nav-link`, `.nav-link-active`.
- **Utilities & Animations (`@layer utilities`)**: `.animate-fade-in`, `.animate-slide-up`, `.animate-slide-in-right`, `.glow-primary`, `.text-gradient`, `.bg-noise`.
- **Typography**: `Inter` loaded in `src/index.html`.

---

## Documentation

- [Architecture Guide](https://github.com/ericksonlopezf/angular-enterprise-app/blob/main/docs/architecture.md) — Standalone topology, Signals vs. RxJS boundaries, interceptor pipeline, reactive forms, and RFC 9457 error handling.
- [CI/CD & Quality Gates](https://github.com/ericksonlopezf/angular-enterprise-app/blob/main/docs/cicd.md) — GitHub Actions workflows (`ci.yml`, `deploy.yml`), Dependabot, Vitest/Angular test runners, and Cloudflare Pages deployment.

---

## Related Repositories

| Repository | Role |
|---|---|
| [`dotnet-enterprise-api`](https://github.com/ericksonlopezf/dotnet-enterprise-api) | Companion `.NET 10.0` Clean Architecture + Dapper + Aspire backend API |
| [`dotnet-shared-kernel`](https://github.com/ericksonlopezf/dotnet-shared-kernel) | Shared domain abstractions consumed by the backend ecosystem |
| [`dotnet-dapper-extensions`](https://github.com/ericksonlopezf/dotnet-dapper-extensions) | PostgreSQL Dapper persistence and bulk `UNNEST` extensions |

---

## Governance & License

- [Contributing Guidelines](https://github.com/ericksonlopezf/angular-enterprise-app/blob/main/CONTRIBUTING.md)
- [Code of Conduct](https://github.com/ericksonlopezf/angular-enterprise-app/blob/main/CODE_OF_CONDUCT.md)
- [Security Policy](https://github.com/ericksonlopezf/angular-enterprise-app/blob/main/SECURITY.md)
- [Support](https://github.com/ericksonlopezf/angular-enterprise-app/blob/main/SUPPORT.md)
- [Changelog](https://github.com/ericksonlopezf/angular-enterprise-app/blob/main/CHANGELOG.md)
- [MIT License](https://github.com/ericksonlopezf/angular-enterprise-app/blob/main/LICENSE) — Copyright © 2026 Erickson Lopez
