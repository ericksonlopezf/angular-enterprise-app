# CI/CD & Quality Gates

This document describes the verified Continuous Integration, Continuous Deployment, dependency automation, and local test execution topology in **angular-enterprise-app**.

---

## 1. Workflow Inventory (`.github/workflows/`)

| Workflow | File | Triggers | Permissions | Secrets Used | Output / Target |
|---|---|---|---|---|---|
| **CI — Angular Enterprise App** | `.github/workflows/ci.yml` | `push` & `pull_request` on `main`, `develop` | `contents: read` | None | `dist/` (7-day artifact), `coverage/` artifact |
| **Deploy — Cloudflare Pages** | `.github/workflows/deploy.yml` | `push` on `main` | `contents: read`, `deployments: write` | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | Deploys `dist/angular-enterprise-app/browser` to Cloudflare Pages (`angular-enterprise-app`) |

All GitHub Actions in both workflows are pinned by full 40-character commit SHAs (`actions/checkout`, `actions/setup-node`, `actions/upload-artifact`, `cloudflare/wrangler-action`) running on `ubuntu-latest` with Node.js `22.x` and `npm` caching enabled.

```mermaid
flowchart LR
    PUSH["Push or PR (main / develop)"] --> CI["ci.yml (ubuntu-latest, Node 22.x)"]
    CI --> INSTALL["npm ci"]
    INSTALL --> TSC["npx tsc --noEmit"]
    TSC --> COV["npx vitest run --coverage --passWithNoTests"]
    COV --> BUILD["npm run build"]
    BUILD --> ART["Upload dist/ and coverage/"]
    MAIN["Push to main"] --> DEP["deploy.yml"]
    DEP --> DBUILD["npm ci + npm run build"]
    DBUILD --> CFP["wrangler-action pages deploy dist/angular-enterprise-app/browser"]
```

---

## 2. Build, Type Check & Bundle Budgets

Defined in `package.json`, `angular.json`, and `tsconfig*.json`:

- **Builder**: `@angular/build:application` (`^22.0.7`) outputting browser bundles to `dist/angular-enterprise-app/browser`.
- **Production Configuration** (`npm run build`, default configuration):
  - Replaces `src/environments/environment.ts` with `src/environments/environment.prod.ts` (`useMockBackend: false`).
  - Enables `outputHashing: "all"`.
  - Enforces bundle budgets: initial bundle warning `1MB` / error `3MB`; per-component style warning `8kB` / error `16kB`.
- **TypeScript Strictness** (`tsconfig.json`, `typescript` `~6.0.2`):
  - `target: "ES2022"`, `module: "preserve"`, `isolatedModules: true`, `noImplicitOverride: true`, `noPropertyAccessFromIndexSignature: true`, `noImplicitReturns: true`, `noFallthroughCasesInSwitch: true`, `strictInjectionParameters: true`, `strictInputAccessModifiers: true`.

---

## 3. Dual Test Runner Topology (`ng test` vs. `vitest.config.ts`)

The repository currently includes two test file naming patterns across `src/app/`:

1. **Full Angular + Vitest Suite (`npx ng test --watch=false` / `npm test`)**:
   - Uses Angular's `@angular/build:unit-test` builder (`angular.json`).
   - Executes **all 8 test files** (`49` test cases total across `*.spec.ts` and `*.test.ts`, all written with Vitest):
     - `src/app/app.spec.ts` (2 tests)
     - `src/app/core/auth/auth.service.spec.ts` (15 tests)
     - `src/app/core/guards/guards.spec.ts` (6 tests)
     - `src/app/core/interceptors/http.interceptors.spec.ts` (5 tests)
     - `src/app/core/services/toast.service.spec.ts` (13 tests)
     - `src/app/core/services/enterprise-api.test.ts` (4 tests)
     - `src/app/features/dashboard/dashboard.component.spec.ts` (2 tests)
     - `src/app/features/products/list/products-list.component.spec.ts` (2 tests)
2. **Standalone Vitest Coverage Suite (`npm run test:coverage` / `ci.yml`)**:
   - Runs `vitest run --coverage` using `vitest.config.ts` (`jsdom`, `@vitest/coverage-v8`, `text` + `lcov` reporters).
   - `vitest.config.ts` explicitly scopes execution to `include: ['src/**/*.test.ts']` (excluding `*.spec.ts`), so `npm run test:coverage` runs the `enterprise-api.test.ts` contract suite (4 tests) and generates `coverage/`.
   - **Operational note**: `vitest.config.ts` retains an older comment describing `*.spec.ts` as Jasmine/Karma, though all `7` `*.spec.ts` suites (`45` tests) use Vitest (`import { vi } from 'vitest'`). To verify full component/service/guard/interceptor test coverage locally before opening a PR, run **both** `npx ng test --watch=false` and `npm run test:coverage`.

---

## 4. Dependency Automation (`.github/dependabot.yml`)

Dependabot runs weekly every **Monday** for two ecosystems:

- **`npm`** (`directory: "/"`): up to `10` open pull requests labeled `dependencies`.
- **`github-actions`** (`directory: "/"`): up to `5` open pull requests labeled `dependencies` and `ci`.

---

## Related Documentation

- [README](../README.md) — Project overview and local development commands
- [Architecture Guide](architecture.md) — Standalone topology, interceptors, Signals vs. RxJS, and design system
- [Contributing Guidelines](../CONTRIBUTING.md) — PR checklist and coding standards
