---
paths:
  - ".github/**"
  - "package.json"
  - "package-lock.json"
---

# CI and dependencies

Moved from CLAUDE.md on 04.12.2026. Read before changing the workflow, the
gate's inputs or the CI key: docs/decisions/ci.md. Numbers from CI runs:
docs/measurements.md.

## Stack facts — verified, do not re-derive

- vitest 5.0.1 needs vite as a required peer; npm installs it automatically. A fresh
  `npm install` of vitest 5.0.1 crashes npm 10.9 ("Cannot read properties of null
  (reading 'edgesOut')"); npm 11 installs it. `npm ci` from today's lockfile needs
  npm 11 too: npm 10.9.9 refuses it as out of sync ("Missing:
  @modelcontextprotocol/server@2.4.0 from lock file"), npm 11.21.2 installs it
  (both checked 11.11.2026 in a scratch copy, Node 22.23.4). In CI, install with
  `npm ci`.
- promptfoo is pinned; ignore its update notice. An upgrade is its own commit.
- GitHub Actions (06.10.2026): runner image ubuntu-24.04, `setup-node` with
  `node-version: 24` gives Node 24.21.0 and npm 11.19.0 (the same npm as locally,
  so the same `allowScripts` warnings). `npm ci` takes 40–47 s of a 57–74 s run.
- A secret that does not exist becomes an empty string: `ANTHROPIC_API_KEY` is
  empty and Anthropic answers 401 `x-api-key header is required` for all 22 emails
  (22 ERRORs, gate: no verdict). Re-running that run after storing the secret
  picked up the new secret (06.10.2026).
- `npm ci` in CI reports 15 `npm audit` vulnerabilities (06.10.2026), all deep in
  dev dependencies (mostly promptfoo's tree: simple-git, basic-ftp,
  source-map-js). Not a failure (exit code 0). Never `npm audit fix --force`: it
  may change major versions, promptfoo included. See Deferred design questions.
- `@ai-sdk/anthropic` 4.0.49 accepts `apiKey` or `authToken` (Bearer), but does
  not do Anthropic's workload identity federation exchange (only Anthropic's own
  SDKs read `ANTHROPIC_IDENTITY_TOKEN_FILE`). See Deferred design questions.
- TypeScript 7.0.2's npm package exports no JavaScript compiler API:
  `require("typescript")` has two keys (the version), no `ts.factory` or
  `ts.SyntaxKind`. Tools that build code with it crash although a peer range
  like `>=5.5.3` lets npm install them (@hey-api/openapi-ts 0.99.0: "Cannot
  read properties of undefined (reading 'AnyKeyword')"), and npm overrides
  cannot give a peer dependency a version of its own (ERESOLVE). Checked in
  4.5; see ERP contract (Module 4.5) for the generator chosen.
