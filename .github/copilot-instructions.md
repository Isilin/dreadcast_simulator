# Dreadcast Simulator - AI Coding Instructions

## Project Overview

This is a French-language character build simulator for Dreadcast, a browser-based cyberpunk RPG. Users create characters by selecting race/gender, equipping items, kits, implants, a drug and titles, with automatic stat calculation and prerequisite checks. Builds are saved locally for guests (1 build) or in the database for signed-in users (5 builds, unlimited with a subscription), and subscribers can publish them to the Community.

**Tech Stack:** React 19 + TypeScript, Vite, TanStack Router, TanStack Query, Zustand, Base UI Components, CSS Modules, Hono + zod-openapi backend (`server/`: Vercel function `api/server.ts` in dev, Node container on forge in prod), Postgres via Drizzle, sign-in through dc-auth (OpenID Connect, `@isilin/dc-auth-client`) with the app's own cookie sessions

## Architecture Pattern: Feature-Sliced Design

Each feature follows a strict `model/services/ui` structure:

```
feature/
  <feature-name>/
    index.ts          # Public exports only
    model/            # State management
      *.types.ts      # TypeScript interfaces, const enums using "as const"
      *.store.ts      # Zustand store: state, actions, initialState, useXState()/useXActions()
      *.rules.ts      # Business logic functions (pure, unit tested)
      *.selectors.ts  # Derived state computations (hooks)
    services/         # Data fetching
      *.repo.ts       # fetchX() functions calling /api
      *.queries.ts    # TanStack Query hooks (useXs)
      *.mapper.ts     # DTO → Domain transformations
      *.errors.ts     # Typed repository errors
    ui/               # React components (each in own folder with .tsx + .module.css + index.ts)
```

**Key Pattern:** Feature folders export through `index.ts` barrel files at root, model, services, and ui levels. Never import from internal subfolders across features.

## State Management Pattern

Feature state lives in module-level **Zustand** stores (no React provider):

1. **Types** define state shape using `const x = [...] as const` and `type X = (typeof x)[number]`
2. **Store** (`create<XStore>`) holds state, actions and an exported `initialState`
3. **Hooks** are thin wrappers: `useXState()` selects the state, `useXActions()` selects actions with `useShallow`
4. Outside React, use `useXStore.getState()` / `useXStore.subscribe()` (persistence, autosave)

Example from [implant.store.ts](src/feature/implant/model/implant.store.ts):

```ts
export const useImplantStore = create<ImplantStore>((set) => ({
  implants: initialState,
  setImplant: (name, level) => {
    set((s) => ({ implants: { ...s.implants, [name]: level } }));
  },
  replaceImplants: (implants) => set({ implants }),
}));

export const useImplantsActions = (): ImplantsActions =>
  useImplantStore(
    useShallow((s) => ({
      setImplant: s.setImplant,
      replaceImplants: s.replaceImplants,
    })),
  );
```

## Data Fetching Strategy

- **Repository Pattern:** `*.repo.ts` files contain `fetchX()` functions calling the `/api` endpoints
- **Typed client:** repos call `callApi` (`src/utils/api-client.ts`), a client derived from the server contract (`@server/api.contract`); responses are validated by the contract schemas, then mapped with `*.mapper.ts`
- **TanStack Query:** Queries defined in `*.queries.ts` wrap repo functions
- **API:** Hono in `server/` (schemas, routes, repos, rules per feature; see CODING_STANDARDS.md "Backend"), typed front client `hc<AppType>`, data in Postgres through Drizzle (`server/db/`, `withAnon` / `withUser`)

## Domain Layer

`src/domain/` contains core types shared across features:

- `Stat` type and `StatValues` metadata (stat tags, labels in French)
- `ItemSpot` enums for equipment slots
- Core interfaces for `Skill`, `Suit`

**Never put feature-specific logic in domain** - keep it minimal and stable.

## CSS Module Conventions

- Every component folder has `ComponentName.module.css`
- Import as `styles` (or `style` in older components like Card)
- Use semantic class names: `.container`, `.header`, `.card`, `.button`
- Global styles in `src/styles/`: `theme.css` (CSS variables), `helpers.css` (utilities), `animations.module.css`

## Absolute Imports

Configured via Vite alias `@` → `./src`, used everywhere:

```typescript
import { Stat } from '@/domain';
import { useImplantsState } from '@/feature/implant';
import { Card } from '@/ui';
```

## UI Components Library

Located in `src/ui/` - reusable components following same folder structure (Component.tsx + Component.module.css + index.ts):

- `AppShell`, `Card`, `Modal`, `Popin`, `Spinner`, `IconButton`, `RemoveButton`, `StatusCounterBadge`, `StatEffects`
- `Icon/*` for SVG icon components
- `UiImage` with caching utility

## Build & Development

```bash
# From the repository root
pnpm dev          # Vite dev server on :5173 (/api proxied to production, API_PROXY_TARGET to change it)
pnpm dev:api      # Local API on :3001 (API_PROXY_TARGET=http://localhost:3001 pnpm dev)
pnpm check        # Format (Oxfmt) + lint (Oxlint) + types, as run in CI; check:fix fixes
pnpm build        # Vite build
pnpm test         # Vitest unit tests
pnpm lint         # Oxlint only; lint:fix fixes
pnpm format       # Oxfmt only; format:check does not write
```

## Persistence

- `src/feature/persistence/` manages build snapshots, autosave and remote builds
- Guests: 1 build in localStorage (key `'dreadcast.builds.v3'`)
- Signed in: builds stored through `/api/builds` (5 slots, unlimited with an active subscription)
- Snapshots store profile, items, kits, implants, drug and titles

## Important Notes

- **French Language:** All UI text and data labels are in French
- **Game Data:** Based on Dreadcast RPG mechanics (stats, implants, items from game), stored in Postgres (forge-pg in production, Neon for Vercel previews; see `server/db/README.md`)
- **Tests:** Vitest unit tests co-located as `*.test.ts`
- **Deployment:** production on forge (Coolify) at https://dc-simulator.isilinbn.fr/, deployed by the release workflow; Vercel only serves dev previews (`dreadcast-simulator-kappa.vercel.app` redirects to production)

## When Adding Features

1. Create feature folder with the model/services/ui structure it needs
2. Define types with `as const` pattern for enums
3. Add a Zustand store if the feature has state
4. Add the endpoint in `server/feature/<name>/` (contract, handlers, repo) and the repo function using `callApi`
5. Add TanStack Query hooks for data fetching
6. Build UI components with CSS modules
7. Export through index.ts at each level
