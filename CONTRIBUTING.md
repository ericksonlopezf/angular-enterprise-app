# Contributing to angular-enterprise-app

Thank you for your interest in contributing! This document provides guidelines for contributing to **angular-enterprise-app**.

## Prerequisites

- **Node.js**: `22.x` (matching `.github/workflows/ci.yml`)
- **npm**: `11.12.1` (declared in `package.json` `packageManager`)
- **Optional backend**: [`dotnet-enterprise-api`](https://github.com/ericksonlopezf/dotnet-enterprise-api) running on `http://localhost:5000/api` when `useMockBackend` is set to `false` in `src/environments/environment.ts`

## Getting Started

1. **Fork** the repository
2. **Clone** your fork locally
3. Create a **feature branch** from `main`: `git checkout -b feature/your-feature`
4. Make your changes and add/update unit tests
5. **Verify** type checking, tests, and production build locally
6. **Commit** with a clear message (Conventional Commits recommended)
7. **Push** to your fork and open a **Pull Request** targeting `main`

> [!NOTE]
> `main` is the active integration branch (`ci.yml` triggers on `main` and `develop`, while `deploy.yml` deploys from `main`).

## Development Setup

```bash
# Clone
git clone https://github.com/<your-username>/angular-enterprise-app.git
cd angular-enterprise-app

# Install dependencies
npm install

# Start dev server (http://localhost:4200, mock backend enabled by default)
npm start

# Type check
npx tsc --noEmit

# Run full Angular + Vitest suite (6 test files, 45 tests)
npx ng test --watch=false

# Run Vitest coverage suite (*.test.ts per vitest.config.ts)
npm run test:coverage

# Build for production
npm run build
```

## Code Standards

- **100% English**: All source code, comments, commit messages, and documentation must be written in English.
- **Prettier & EditorConfig**: Formatting enforced via `.prettierrc` and `.editorconfig`.
- **TypeScript Strict Mode**: TypeScript `~6.0.2` with `noImplicitOverride`, `noPropertyAccessFromIndexSignature`, `noImplicitReturns`, and `noFallthroughCasesInSwitch`.
- **Angular 22 Standalone Components**: Use standalone components and modern built-in control flow (`@if`, `@for`); no NgModules.
- **Signals vs. RxJS**: Use Angular Signals for synchronous UI/application state and RxJS 7 strictly for HTTP streams, interceptors, and debounced event pipelines.
- **Tailwind CSS v4 (`^4.3.5`)**: Use CSS-first `@theme` tokens and utility classes configured via `.postcssrc.json` (`@tailwindcss/postcss`) and `src/styles.css`.
- **ASCII Identity**: Copyright headers and metadata use ASCII `Erickson Lopez`.

## Pull Request Guidelines

- **One concern per PR** — keep changes focused and aligned with `.github/PULL_REQUEST_TEMPLATE.md`.
- **Include tests** — cover new services, interceptors, guards, or DTO contracts (`*.spec.ts` / `*.test.ts`).
- **Update CHANGELOG.md** — document notable changes under `## [Unreleased]` following [Keep a Changelog v1.1.0](https://keepachangelog.com/en/1.1.0/).
- **Follow the architecture** — maintain clean separation across `src/app/core/`, `src/app/features/`, and `src/app/shared/` (see [docs/architecture.md](docs/architecture.md)).

## What NOT to Contribute

- External state management libraries (`NgRx`, `Akita`, etc.) — Angular Signals + RxJS 7 are the chosen architecture.
- CSS frameworks other than Tailwind CSS v4.
- Build or test artifacts (`dist/`, `coverage/`, `node_modules/`).

## Community & Support

Please review our [Code of Conduct](CODE_OF_CONDUCT.md), [Security Policy](SECURITY.md), and [Support Guide](SUPPORT.md) before participating.

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE) (`Copyright (c) 2026 Erickson Lopez`).
