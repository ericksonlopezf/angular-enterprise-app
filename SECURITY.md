# Security Policy

## Supported Versions

| Version | Status | Notes |
|---|---|---|
| `2.0.0` (`main`) | Supported | Active reference frontend aligned with `dotnet-enterprise-api` `v2.0.0` |
| `1.0.0` | Unsupported | Initial baseline release |

## Reporting a Vulnerability

If you discover a security vulnerability, **please do not open a public issue.**

Instead, email **[ericksonlopezf@gmail.com](mailto:ericksonlopezf@gmail.com)** with:

1. **Description** of the vulnerability
2. **Steps to reproduce** (or a proof-of-concept)
3. **Impact assessment** — what an attacker could achieve
4. **Suggested fix** (optional)

### What to Expect

- **Acknowledgement** within 48 hours
- **Resolution target** within 14 days for critical issues
- Credit in the release notes (unless you prefer to remain anonymous)

## Security Boundaries & Supply Chain

- **Mock Backend Isolation**: `mockInterceptor` in `src/app/core/interceptors/mock.interceptor.ts` is registered conditionally in `src/app/app.config.ts` only when `environment.useMockBackend` is `true` (`src/environments/environment.ts`). Production builds (`src/environments/environment.prod.ts`) replace `environment.ts` and set `useMockBackend: false`.
- **Client Token Storage**: `AuthService` stores `access_token`, `refresh_token`, and `user_info` in `localStorage` for demonstration convenience; production deployments with elevated XSS threat models should evaluate `HttpOnly` cookie sessions at the backend edge.
- **Dependency & Action Pinning**: GitHub Actions in `.github/workflows/ci.yml` and `.github/workflows/deploy.yml` are pinned by 40-character commit SHAs and monitored weekly by `.github/dependabot.yml` for both `npm` and `github-actions` ecosystems.

## Scope

This policy applies to the `angular-enterprise-app` repository. For vulnerabilities in backend services or libraries, report to the corresponding repository:

- [`dotnet-enterprise-api`](https://github.com/ericksonlopezf/dotnet-enterprise-api)
- [`dotnet-shared-kernel`](https://github.com/ericksonlopezf/dotnet-shared-kernel)
- [`dotnet-dapper-extensions`](https://github.com/ericksonlopezf/dotnet-dapper-extensions)
