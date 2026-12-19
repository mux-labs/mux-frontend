# Mux Frontend

Mux Protocol provides invisible wallets and account abstraction on Stellar/Soroban.
This repository (`mux-frontend`) contains the web client.

## Getting started

```bash
npm install
npm run dev
```

## Security

See [`docs/security-ux-guards.md`](docs/security-ux-guards.md) for the security and UX guardrails that apply to this frontend.

### Content Security Policy: `connect-src` API allowlist

The frontend ships a strict Content Security Policy. The `connect-src` directive is
**fail-closed**: it only permits the API/RPC origins that are explicitly allowlisted,
and it never falls back to a wildcard (`*`) or a broad scheme source (e.g. `https:`).

- The allowlist is derived from a single, typed, explicit source of truth rather than
  inline string literals scattered across the config.
- Origins are environment-driven with safe defaults, so unset or unknown origins are
  **not** silently permitted.
- Adding a new backend, RPC, or Horizon endpoint requires adding its origin to the
  allowlist; anything not listed is blocked by the browser.

When you introduce a new external API dependency, update the `connect-src` allowlist
in the CSP configuration and document the origin here so reviewers can verify it.

## Testing

End-to-end tests live in [`tests/e2e/`](tests/e2e/).

## Handsoff notes

<!-- handsoff-issue-1146 -->
- #1146: Add a regression test for ActivityPage in src/app/dashboard/activity/page.tsx

<!-- handsoff-issue-1147 -->
- #1147: Add a regression test for parseConnectSrcOrigins in next.config.csp.ts

<!-- handsoff-issue-1148 -->
- #1148: Add a regression test for resolveConnectSrcOrigins in next.config.csp.ts

<!-- handsoff-issue-1150 -->
- #1150: Add a regression test for getConnectSrcAllowlist in next.config.csp.ts

<!-- handsoff-issue-1152 -->
- #1152: Add a regression test for Set in next.config.ts

<!-- handsoff-issue-1154 -->
- #1154: Add a regression test for resolveConnectSrcOrigins in next.config.ts

<!-- handsoff-issue-1155 -->
- #1155: Add a regression test for buildConnectSrcDirective in next.config.ts

<!-- handsoff-issue-1158 -->
- #1158: Add a regression test for headers in next.config.ts

<!-- handsoff-issue-1294 -->
- #1294: Hold isCsrfSafe in src/lib/http/credentials.ts to its documented behavior

<!-- handsoff-issue-1280 -->
- #1280: Hold assertRealBackendCredentials in playwright.real-backend.config.ts to its documented behavior

<!-- handsoff-issue-1328 -->
- #1328: Hold the signature of getConfig in scripts/husky-guard.ts

<!-- handsoff-issue-1330 -->
- #1330: Hold the signature of resolveConfiguredNetwork in src/lib/api-client.ts
