# CMRS AMA Client

## Tech Stack

**UI:** [ShadcnUI](https://ui.shadcn.com) (TailwindCSS + RadixUI)
**Build Tool:** [Vite](https://vitejs.dev/)
**Routing:** [TanStack Router](https://tanstack.com/router/latest)
**Type Checking:** [TypeScript](https://www.typescriptlang.org/)
**Linting/Formatting:** [Eslint](https://eslint.org/) & [Prettier](https://prettier.io/)
**Icons:** [Tabler Icons](https://tabler.io/icons)

## Run Locally (Yarn-first)

Clone the project

```bash
git clone git@github.com:oozou/cmrs-frontend.git
cd cmrs-frontend
```

Install & run with Yarn

```bash
yarn install
yarn dev
```

Yarn 4.4.0 — recommended (CI parity)

```bash
# enable corepack if needed
corepack enable
# activate the specific Yarn version
corepack prepare yarn@4.4.0 --activate
# optionally pin the repo to the version for all contributors
yarn set version 4.4.0
# verify
yarn -v
```

Quick commands

```bash
# dev / build / preview
yarn dev
yarn build
yarn preview

# lint / format
yarn lint
yarn format
yarn run format:check
```

## Overview & Architecture (short)

- src/main.tsx — app entry point (QueryClient + TanStack Router)
- src/routes — file-based pages
- src/api — typed services + hooks (ama, auth, user, tenant, etc.)
- src/components — UI primitives, layout, upload, charts
- src/hooks, src/context, src/store, src/services — helpers and state

Key libs: React, Vite, TypeScript, TailwindCSS + ShadcnUI, TanStack Router, @tanstack/react-query, Ky/axios, Zustand.

## Environment

> **Note:** `NODE_ENV` and Vite build modes are two different concepts.
>
> - `NODE_ENV` controls build optimizations ("production"/"development")
> - Vite modes control which env files are loaded and can be custom ("development", "staging", "production", etc.)
>   See: https://vite.dev/guide/env-and-mode#node-env-and-modes

Vite envs (import.meta.env). Sample `.env.example`:

```
VITE_API_URL=https://api.cmrs.oozou.network/
```

Set env in shell:

```bash
export VITE_API_URL='https://my-local-api:7000'
yarn dev
```

## Streaming (AMA / real-time)

This project uses SSE streaming for AMA. For local testing you may need the backend streaming server. Example:

```bash
# run backend streaming server
python -m uvicorn fastapi-server:app --host 0.0.0.0 --port 7000
# then run frontend
yarn dev
```

See repo docs for more details if you need step-by-step streaming debug.

## Contributing / Common tasks

- Add routes: edit src/routes/ (file-route format)
- Add API endpoints: extend src/api/<domain> and add hooks
- Add UI: src/components/ui
- State: src/store (Zustand)
- Start dev server: yarn dev
- Formatting / linting: yarn run format / yarn lint
- Find unused exports: knip is available

## CI & releases

CI may use Yarn (see .github workflows). Keep version in package.json up-to-date for releases.

## Questions / Next steps

If you'd like, I can split a short CONTRIBUTING.md or create a quick local dev checklist (including backend stubs).
