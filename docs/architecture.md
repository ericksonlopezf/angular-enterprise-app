# Architecture Guide

This document specifies the frontend architecture, state boundaries, HTTP interceptor pipeline, reactive validation model, Tailwind CSS v4 CSS-first design system, and `dotnet-enterprise-api` contract parity for **angular-enterprise-app**.

---

## 1. Standalone Feature Topology

The application uses Angular 22 standalone components bootstrapped via `bootstrapApplication(App, appConfig)` (`src/main.ts`) with zero `NgModule` declarations. Code is partitioned into three unidirectional layers under `src/app/`:

- **`core/`**: Singleton infrastructure services (`AuthService`, `ProductService`, `OrderService`, `InventoryService`, `TenantService`, `ThemeService`, `ToastService`), functional route guards (`authGuard`, `adminGuard`, `guestGuard`), functional HTTP interceptors (`jwtInterceptor`, `errorInterceptor`, `mockInterceptor`), TypeScript contract models (`models.ts`), and RFC 9457 error extraction (`error-utils.ts`).
- **`features/`**: Lazy-loaded route modules for `auth` (`LoginComponent`, `RegisterComponent`), `dashboard` (`DashboardComponent`), and `products` (`ProductsListComponent`, `ProductDetailComponent`).
- **`shared/`**: Reusable UI shell components (`LayoutComponent`, `ToastComponent`).

```mermaid
flowchart LR
    R["app.routes.ts (Lazy Routes)"] --> G1["guestGuard"]
    R --> G2["authGuard"]
    G1 --> AUTH["features/auth (Login, Register)"]
    G2 --> LAYOUT["shared/LayoutComponent"]
    LAYOUT --> DASH["features/dashboard"]
    LAYOUT --> PROD["features/products (List, Detail)"]
    AUTH --> CORE["core/ (AuthService, ToastService, ThemeService)"]
    DASH --> CORE
    PROD --> CORE
    CORE --> HTTP["HttpClient + Interceptors"]
```

### Routing & Component Input Binding

`app.config.ts` registers `provideRouter(routes, withComponentInputBinding())`, allowing `ProductDetailComponent` to receive the `:id` route parameter directly via `@Input() id!: string` without subscribing manually to `ActivatedRoute.params`.

| Path | Guard | Loader | Title Metadata |
|---|---|---|---|
| `""` | — | Redirects to `dashboard` | — |
| `auth/login` | `guestGuard` | Lazy `LoginComponent` | — |
| `auth/register` | `guestGuard` | Lazy `RegisterComponent` | — |
| `dashboard` | `authGuard` | Lazy `DashboardComponent` inside `LayoutComponent` | `Dashboard` |
| `products` | `authGuard` | Lazy `ProductsListComponent` inside `LayoutComponent` | `Products` |
| `products/:id` | `authGuard` | Lazy `ProductDetailComponent` inside `LayoutComponent` | `Product Details` |
| `**` | — | Redirects to `dashboard` | — |

---

## 2. State Management: Signals vs. RxJS

The architecture enforces a strict separation between synchronous reactive state and asynchronous event/HTTP pipelines:

| Responsibility | Mechanism | Concrete Usage in Codebase |
|---|---|---|
| Synchronous UI & session state | **Angular Signals** (`signal`, `computed`, `effect`) | `AuthService.user` / `isAuthenticated` / `isAdmin` / `displayName`, `ThemeService.theme` + `effect()`, `ToastService.toasts`, service loading flags (`isLoading`, `isSaving`, `isSubmitting`, `isProcessing`), component signals (`data`, `currentPage`, `pages`, `product`) |
| Asynchronous HTTP transport | **RxJS 7** (`Observable`, `pipe`, `tap`, `catchError`, `switchMap`) | `HttpClient` service methods in `AuthService`, `ProductService`, `OrderService`, `InventoryService`, `TenantService` |
| Debounced user input & router events | **RxJS 7** (`Subject`, `debounceTime`, `distinctUntilChanged`, `filter`, `map`) | `ProductsListComponent.search$` (`debounceTime(350)`), `LayoutComponent` listening to `NavigationEnd` |
| Refresh state stream | **RxJS 7** (`BehaviorSubject`) | `AuthService._isRefreshing` coordinating concurrent refresh tracking |

---

## 3. HTTP Interceptor Pipeline & Auth Flow

`app.config.ts` composes `provideHttpClient(withInterceptors(interceptors))` in deterministic order:

1. **`jwtInterceptor`** (`src/app/core/interceptors/http.interceptors.ts`): Skips `/auth/login`, `/auth/register`, and `/auth/refresh`; attaches `Authorization: Bearer <token>` on all other requests; intercepts HTTP `401`, retries directly if a concurrent call already rotated the token, or triggers `auth.refreshToken()` and retries or logs out on refresh failure.
2. **`errorInterceptor`** (`src/app/core/interceptors/http.interceptors.ts`): Catches `HttpErrorResponse` and attaches a normalized `userMessage` via `extractApiErrorMessage(error)`.
3. **`mockInterceptor`** (`src/app/core/interceptors/mock.interceptor.ts`): Registered **last** (innermost) **only** when `environment.useMockBackend === true` (`src/environments/environment.ts`). In production builds (`angular.json` `fileReplacements` -> `src/environments/environment.prod.ts`), `useMockBackend` is `false` and `mockInterceptor` is excluded from the pipeline.

```mermaid
sequenceDiagram
    participant UI as Component
    participant JWT as jwtInterceptor
    participant ERR as errorInterceptor
    participant API as Backend or mockInterceptor
    UI->>JWT: HttpClient request
    JWT->>ERR: Add Bearer token (non-auth routes)
    ERR->>API: Forward request
    alt 401 Unauthorized
        API-->>ERR: 401 HttpErrorResponse
        ERR-->>JWT: Forward 401
        JWT->>API: POST /auth/refresh
        alt Refresh succeeds
            API-->>JWT: New accessToken + refreshToken
            JWT->>API: Retry original request
        else Refresh fails
            JWT->>UI: AuthService.logout() to /auth/login
        end
    else RFC 9457 / 4xx / 5xx Error
        API-->>ERR: HttpErrorResponse
        ERR-->>UI: Error with normalized userMessage
    end
```

---

## 4. Reactive Forms & RFC 9457 Error Handling

### Form Validation Boundaries

- **`LoginComponent`**: `FormBuilder.group` with `Validators.required` and `Validators.email` on `email`, `Validators.required` and `Validators.minLength(8)` on `password`.
- **`RegisterComponent`**: `FormBuilder.group` requiring `firstName`, `lastName`, valid `email`, and `password` (`minLength(8)`), paired with client-side strength scoring (`Weak` through `Very Strong`).
- **`ProductsListComponent`**: `createForm` (`name`, `description`, `price`, `initialStock`) for modal product creation; template search and page-size controls use `FormsModule` (`[(ngModel)]`) feeding the debounced `search$` stream.
- **`ProductDetailComponent`**: `editForm` (`name` required, `description`, `price` required + `Validators.min(0.01)`) and `stockAdjustment` bound to `POST /api/products/:id/stock`.

### RFC 9457 ProblemDetails Normalization (`extractApiErrorMessage`)

`src/app/core/models/error-utils.ts` matches `dotnet-enterprise-api`'s `MapFailure` response formats in strict precedence order:

1. Non-empty plain string payloads (`Results.NotFound(error.Description)` / `Results.Conflict(error.Description)`).
2. `ProblemDetails.detail` when non-empty.
3. `HttpValidationProblemDetails.errors` (`Record<string, string[]>`) flattened into a space-joined string.
4. `ProblemDetails.title` fallback.
5. Status-code fallbacks (`0` unreachable, `403` forbidden, `404` not found, `409` conflict, default unexpected error).

---

## 5. Tailwind CSS v4 Design System

The styling layer uses **Tailwind CSS `^4.3.5`** with **`@tailwindcss/postcss` `^4.3.5`** (`postcss` `^8.5.19`) configured via `.postcssrc.json` and CSS-first `@theme` blocks (eliminating legacy `tailwind.config.js` and `autoprefixer`):

- **`.postcssrc.json`**: Registers `@tailwindcss/postcss` directly into Angular's `@angular/build:application` CSS pipeline.
- **`src/styles.css`**: Declares `@import "tailwindcss";`, registers `@custom-variant dark (&:where(.dark, .dark *));` for class-driven dark mode, defines `@theme` tokens (`--font-sans`, `--color-primary-50..900`, and light `--color-surface-50..950` RGB colors), overrides `--color-surface-500..950` inside `@layer base { .dark { ... } }` so `color-mix()` opacity modifiers react dynamically to theme switches, and provides reusable component primitives (`.glass-card`, `.btn-primary`, `.btn-secondary`, `.btn-danger`, `.btn-icon`, `.input-field`, `.badge-*`, `.table-*`, `.stat-card`, `.nav-link*`) plus `@keyframes` and linear gradient utilities (`fadeIn`, `slideUp`, `slideInRight`, `bg-linear-to-*`).
- **`ThemeService`**: Persists theme choice (`'light' | 'dark'`) in `localStorage` under `app_theme`, falls back to `prefers-color-scheme: light` or `'dark'`, and toggles the `.dark` class on `document.documentElement` via `effect()`.

---

## 6. Contract Parity with `dotnet-enterprise-api` (`v2.0.0`)

`src/app/core/models/models.ts` and the core services track `dotnet-enterprise-api` contracts:

- **`PagedList<T>` (`BC-001` in `2.0.0`)**: Uses `page`, `pageSize`, `totalCount`, `totalPages`, `hasPreviousPage`, `hasNextPage`, and optional `nextPageUrl` / `previousPageUrl`, matching `EricksonLopez.Pagination.AspNetCore.PagedResponse<T>`.
- **`Product` / `ProductDto`**: Uses `id`, `name`, `description`, `price`, `stockQuantity`, `isActive`, `createdAt`.
- **Multi-Tenant & Idempotent Services**: `OrderService` (`X-Tenant-ID`, optional `X-Idempotency-Key`), `InventoryService` (`X-Tenant-ID` on `/inventory/receive` and `/inventory/batch-kardex`), and `TenantService` (`X-Tenant-ID` on `/tenants/current` backed by `activeTenantId` signal) are implemented as typed client contracts ready for multi-tenant backend routes.
- **Scope Boundary**: `mockInterceptor` covers `/auth/login`, `/products`, `/products/:id`, `/products/:id/stock`, and `/stats`; `/auth/register`, `/auth/refresh`, `/orders`, `/inventory`, and `/tenants` pass through `mockInterceptor` to `HttpClient` and require a live backend when invoked outside unit tests.

---

## Related Documentation

- [README](../README.md) — Project overview, directory map, and local commands
- [CI/CD & Quality Gates](cicd.md) — GitHub Actions workflows, test suites, and Cloudflare Pages deployment
