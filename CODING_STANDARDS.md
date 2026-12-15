# Coding Standards - Dreadcast Simulator

This document defines the coding standards and style guide for the Dreadcast Simulator project. All contributions should follow these rules to maintain consistency, quality, and maintainability.

## 1. Introduction

**Purpose:** Establish consistent coding standards to improve code quality, maintainability, and team collaboration for the Dreadcast Simulator character build simulator.

**Scope:** Applies to all TypeScript, React, CSS, and related files in the project.

## 2. Project Architecture

### Feature-Sliced Design

- Use strict feature folder structure: `model/services/ui`
- Each feature has its own isolated folder under `src/feature/`
- Export all public APIs through `index.ts` barrel files
- Never import from internal subfolders across features

### Directory Structure

```typescript
feature/
  <feature-name>/
    index.ts          # Public exports only
    model/            # State management
      *.types.ts      # TypeScript interfaces, const enums
      *.store.ts      # Zustand store: state + actions + initialState, useXState()/useXActions()
      *.rules.ts      # Business logic functions (pure, unit tested)
      *.selectors.ts  # Derived state computations (hooks)
    services/         # Data fetching
      *.repo.ts       # fetchX() functions calling the /api endpoints
      *.queries.ts    # TanStack Query hooks (useXs)
      *.mapper.ts     # DTO → Domain transformations
      *.errors.ts     # Typed repository errors
    ui/               # React components
      Component/      # Each component in own folder
        Component.tsx + Component.module.css + index.ts
```

## 3. Naming Conventions

| Item             | Convention                                  | Example                               |
| ---------------- | ------------------------------------------- | ------------------------------------- |
| Files            | `kebab-case` or `PascalCase` for components | `user-session.ts`, `Card.tsx`         |
| Variables        | `camelCase`                                 | `userName`, `isLoading`               |
| Functions        | `camelCase`                                 | `fetchUserData()`, `calculateStats()` |
| React Components | `PascalCase`                                | `UserCard`, `ImplantSelector`         |
| Types/Interfaces | `PascalCase`                                | `User`, `ImplantState`                |
| Enums (const)    | Array with `PascalCase` + `as const`        | `ImplantNameValues`                   |
| Type from const  | `PascalCase`                                | `type ImplantName = ...`              |
| Constants        | `UPPER_SNAKE_CASE`                          | `MAX_RETRIES`, `MAX_IMPLANTS`         |
| CSS Classes      | `camelCase` in modules                      | `.container`, `.headerTitle`          |

## 4. TypeScript Standards

### Type System Best Practices

- **Never use `any`** - prefer `unknown` with type guards
- Use `const` assertions for immutable data: `as const`
- Define discriminated unions for complex state (e.g. drag-and-drop payloads)
- Use proper type imports: `import type { ... }`
- Implement interfaces over type aliases for object shapes

### Const Assertion Pattern (Required)

```typescript
// ✅ Correct - Use const assertion for enums
export const ImplantNameValues = [
  'Génie',
  'Réplicateur',
  'Sain et sauf',
  // ...
] as const;
export type ImplantName = (typeof ImplantNameValues)[number];

// ❌ Wrong - Don't use traditional enums
enum ImplantName {
  GENIE = 'Génie',
  // ...
}
```

### Generic and Utility Types

- Use TypeScript utility types: `Partial<T>`, `Pick<T>`, `Omit<T>`
- Prefer `Record<string, T>` over `{ [key: string]: T }`
- Use `PropsWithChildren<T>` for React components with children

## 5. React Standards

### Component Patterns (Required)

- **Always use functional components** with hooks
- Use `PropsWithChildren` for components accepting children
- Separate concerns: presentation vs. logic components
- Extract complex logic into custom hooks

### Zustand Store Pattern (Required)

```typescript
// ✅ Correct - Zustand store with state + actions + initialState
import { create } from 'zustand';
import { useShallow } from 'zustand/react/shallow';

interface ImplantStore {
  implants: ImplantsState;
  setImplant: (name: ImplantName, level: number) => void;
  replaceImplants: (state: ImplantsState) => void;
}

export const initialState: ImplantsState = {/* ... */};

export const useImplantStore = create<ImplantStore>((set) => ({
  implants: initialState,
  setImplant: (name, level) =>
    set((s) => ({ implants: { ...s.implants, [name]: level } })),
  replaceImplants: (implants) => set({ implants }),
}));

// Thin hook wrappers over the store; actions use useShallow for stable references
export const useImplantsState = (): ImplantsState =>
  useImplantStore((s) => s.implants);

export const useImplantsActions = (): ImplantsActions =>
  useImplantStore(
    useShallow((s) => ({
      setImplant: s.setImplant,
      replaceImplants: s.replaceImplants,
    })),
  );
```

### CSS Modules Pattern (Required)

```typescript
// ✅ Correct - Import CSS modules as 'styles'
import styles from './Card.module.css';

export const Card = ({ children, className, ...others }) => {
  return (
    <article className={`${styles.card} ${className}`} {...others}>
      {children}
    </article>
  );
};
```

### Hook Dependencies

- Always specify complete dependency arrays in `useEffect`
- Wrap functions in `useCallback` if used in dependencies
- Use `useMemo` for expensive computations only

## 6. Formatting and Style

### Code Formatting

- **Indentation:** 2 spaces (enforced by Oxfmt)
- **Line length:** Max 100 characters
- **Quotes:** Single quotes for strings, double for JSX attributes
- **Semicolons:** Always required
- **Trailing commas:** Required in multiline structures

### Import Organization

Sorted by Oxfmt (`fmt.sortImports` in `vite.config.ts`): `pnpm format` or the
pre-commit hook fixes the order.

```typescript
// ✅ Correct import order
import { useMemo } from 'react';

import { computeImplantsCount } from '../../model/implant.rules';
import { useImplantsState } from '../../model/implant.store';
import styles from './ImplantsPanel.module.css';

import type { Stat } from '@/domain';
import { StatusCounterBadge } from '@/ui';
```

1. React and external libraries
2. Internal relative imports
3. Absolute imports from `@/domain`, `@/feature`, `@/ui`
4. Type-only imports marked with `import type`

### File Structure

- End files with a newline
- Use UTF-8 encoding without BOM
- One blank line between top-level declarations
- Group related imports together

## 7. State Management Standards

### Zustand Store Pattern (Required)

- Use Zustand (`create<StoreType>`) for all feature state
- Define state fields and actions in the same store
- Export `initialState` as a named constant for use in persistence and tests
- Use `useShallow` from `zustand/react/shallow` for dispatch hooks that return objects
- Expose thin hook wrappers (`useXState`, `useXActions`) over the store

### Cross-Store Access

- Access store state imperatively outside React with `useXxxStore.getState()`
- Subscribe to store changes with `useXxxStore.subscribe(callback)` for side effects
- No React Provider wrapping required; stores are module-level singletons

### State Shape

- Use normalized state structures when appropriate
- Prefer immutable updates with spread operators inside `set()`
- Use `Record<K, V>` for key-value state mappings

## 8. Data Layer Standards

### Repository Pattern (Required)

```typescript
// ✅ Correct repository implementation: typed client of the API (Hono RPC)
export const fetchItems = async (signal?: AbortSignal): Promise<Item[]> => {
  const items = await callApi((client) => client.api.items.$get(), {
    signal,
    ErrorClass: ItemRepositoryError,
    failed: {
      code: ITEM_REPOSITORY_ERROR_CODE.FETCH_ITEMS_FAILED,
      message: 'Impossible de recuperer la liste des items.',
    },
    invalid: {
      code: ITEM_REPOSITORY_ERROR_CODE.INVALID_ITEMS_PAYLOAD,
      message: 'Le format des items recus est invalide.',
    },
  });

  return items.map(toDomain);
};
```

### API Data

- `/api` is called through `callApi` (`src/utils/api-client.ts`), a
  `hc<AppType>` client: paths, parameters, bodies and responses are typed from
  the server routes, with no code generation. Failures become the feature's
  `RepositoryError` (API `{ error, code }` kept with `apiMessage`)
- The session travels in its HttpOnly cookie (same origin): signed-in calls
  only check `requireSession()` (`@/feature/auth`) first, for their typed
  error; a 401 clears the signed-in user (`onUnauthorized`)
- Import from `@server/...` only types (`import type`): zod and the server
  code never reach the browser
- DTOs (route schema types) are mapped to domain models in `*.mapper.ts`
- The API itself lives in `server/` (see Backend below)

### Backend (`server/`) (Required)

The API is a Hono app (`@hono/zod-openapi`) with two entry points: the Vercel
function `api/server.ts` (dev; `vercel.json` rewrites every `/api/*` route to
it) and the Node server `server/node.ts` (prod container on forge, which also
serves the built front).

```typescript
server/
  app.ts              # createApp(deps): every router under /api, error handler; AppType
  deps.ts             # Deps: services behind the routes
  live.ts             # makeLiveDeps(): production services (Postgres)
  api.docs.ts         # /api/docs (Scalar) and /api/openapi.json
  node.ts             # Node server: API + static front (pnpm dev:api, Docker)
  platform/           # sign-in through dc-auth and session guards, errors, cache, validation
  db/                 # Drizzle: schema.ts, client.ts (withAnon / withUser), migrations/
  feature/<name>/
    <name>.schema.ts          # zod payloads and DTOs (also read by the front, as types)
    <name>.routes.ts          # createRoute + handlers: orchestration only
    <name>.repo.ts            # repository interface, one method per query
    <name>.repo.postgres.ts   # its Drizzle implementation (+ .test.ts on PGlite)
    <name>.rules.ts           # Pure functions (unit tested)
```

- Routes are chained (`featureRouter().openapi(...).openapi(...)`) so that
  `AppType` carries every route for the typed client
- `app.ts`, routes, schemas and repository interfaces must not import Node
  APIs or implementations: the front type-checks them through `AppType`
- Errors: throw the helpers of `platform/http-errors.ts` (wire body
  `{ error, code? }`); a `DbError` left uncaught is a 500 with its message,
  `mapDbError(promise, toCommunityError)` translates it otherwise
- Request validation failures: the generic 400, or the route's own error with
  `invalidRequestAs(...)` in its middlewares (it runs before the validators)
- Signed-in routes use `requireUser` and read `c.var.user`; guest-friendly
  ones use `optionalUser` (`c.var.maybeUser`). User-scoped repositories are
  built per request: `deps.builds(c.var.user)`
- Cache: `publicCache` for reference data, `noStore` for user data
- Database access: every query runs in `withAnon(db, tx => ...)` or
  `withUser(db, user, tx => ...)`, a transaction under the `anon` /
  `authenticated` role with the caller in `app.user_id` / `app.role`: row
  level security, `private.user_id()` and `private.is_admin()` apply. Never
  query outside them (only the sign-in itself does, as the server's role)
- The schema keeps the JSON of the PostgREST era: `timestamptz()` columns read
  as ISO strings with `+00:00`, numerics as numbers, SQL functions called
  through `jsonRows(...)` (`to_jsonb` of each row)
- Validate loosely typed rows (function results, JSON and text columns) with
  `decodeRows(schema)` instead of casting them
- Schema changes: edit `db/schema.ts`, then `pnpm db:generate --name <change>`
  (SQL by hand for policies and functions) in `db/migrations/`; never edit an
  applied migration. Applied at startup by the container (`DB_MIGRATE=1`, the
  image default), and by the Vercel build on each preview database branch
  (`pnpm db:preview-setup`). The migrator refuses a database without
  migration history (the old Supabase one). Details in `server/db/README.md`
- Catalogue seeds live in `db/seeds/` and must stay replayable
  (`ON CONFLICT`): preview builds replay them on every deployment
- Repository tests run on PGlite (Postgres in WASM, no Docker):
  `makeTestDb()` of `db/testing/test-db.ts` migrates and seeds a fresh
  database; CI also boots the image against a real Postgres 18 provisioned
  like forge-pg
- Tests: `server/testing/test-api.ts` (`makeTestApi`) runs the whole API over
  fake repositories with the real auth middlewares; `pnpm api:diff <ref> <candidate>`
  compares two deployments
- API reference: `/api/docs` (OpenAPI document at `/api/openapi.json`)
- Production image: `Dockerfile` (built by GitHub Actions, `deploy-prod.yml`);
  `pnpm build:server` (`vp pack`) bundles `server/node.ts` into `dist-server/index.js`

### TanStack Query Integration

- Define query hooks in separate `*.queries.ts` files
- Use proper error handling and loading states
- Implement appropriate cache invalidation strategies

## 9. French Language Standards

### Localization Requirements

- All user-facing text must be in French
- Use authentic French RPG terminology
- Maintain consistent translation of game mechanics
- Comments for business logic can be in French or English

### Game Terminology

- Use proper French terms for RPG concepts
- Maintain consistency in stat names and descriptions
- Ensure proper accent marks and special characters
- Use appropriate gender agreements in French text

## 10. Error Handling

### Error Boundaries

- Implement React Error Boundaries for component-level errors
- Provide meaningful fallback UIs
- Log errors appropriately for debugging

### Type Safety

- Use type guards for runtime type checking
- Validate external data at the boundary (zod route schemas on the server)
- Handle async errors in effects and event handlers
- Provide user-friendly error messages in French

## 11. Testing Standards

### Test Structure

- Unit tests run with Vitest (`pnpm test`, through Vite+), co-located as `*.test.ts`
- Focus on pure logic: `*.rules.ts`, helpers, handlers, schemas and mappers
- Test behavior, not implementation details
- UI flows: Playwright end-to-end tests in `e2e/` (`pnpm e2e`) run the built
  front against the real API on an in-memory Postgres (`server/local-pglite.ts`);
  each test signs in with its own account. Mobile is still checked by hand

### Test Organization

- Co-locate tests with components when logical
- Use descriptive test names in English
- Test happy path and error scenarios
- Validate accessibility features

## 12. Performance Guidelines

### Optimization Strategies

- Use `React.memo` sparingly for expensive components
- Implement proper `useMemo` and `useCallback` usage
- Avoid unnecessary re-renders with narrow store selectors (`useShallow`)
- Use code splitting for large features

### Bundle Optimization

- Use dynamic imports for lazy loading
- Minimize external dependencies
- Implement proper tree shaking
- Monitor bundle size impact

## 13. Comments and Documentation

### Code Comments

- Explain **why**, not **what**
- Document complex business logic and game mechanics
- Use JSDoc for public APIs and exported functions
- Maintain French terminology explanations

### Documentation Standards

- Keep README files updated with current setup
- Document architectural decisions and trade-offs
- Explain feature-specific patterns and conventions
- Provide examples for complex implementations

## 14. Git and Version Control

### Commit Standards

- PRs are squash-merged into `develop`: the **PR title** becomes the commit
  message, so it must be a conventional commit in English (`feat: …`,
  `fix: …`, `perf: …`, `feat!: …` for a breaking change). The `PR title`
  workflow checks it. Commits inside the branch are free-form.
- `chore:`, `ci:`, `docs:`, `test:`, `refactor:` and `build:` stay out of the
  CHANGELOG.

### Releases

- release-please keeps a release PR open on `develop`, built from the PR
  titles. Merging it tags `vX.Y.Z`, publishes the GitHub release,
  fast-forwards `main` to that commit and deploys it on forge.
- Never push or merge into `main`: the release workflow is its only writer.
  No PR from `main` back into `develop` is ever needed.
- Urgent fix: a `fix:` PR into `develop`, then merge the release PR.
- Roll back: Actions > Deploy prod > Run workflow with the previous tag.
  Migrations only go forward: keep them compatible with the previous release.
- Releases stay off until the repository variable `RELEASES_ENABLED` is
  `true`.

### Branch Naming

- Use `feature/description` for new features
- Use `fix/description` for bug fixes
- Use `refactor/description` for refactoring work

## 15. Development Workflow

### Build and Lint

```bash
# Required commands
pnpm dev          # Start development server (/api proxied to production)
pnpm dev:api      # Local API on :3001 (API_PROXY_TARGET=http://localhost:3001 pnpm dev)
pnpm check        # Format (Oxfmt), lint (Oxlint) and types in one pass, as run in CI
pnpm check:fix    # Same, fixing what can be fixed
pnpm build        # Front build (vp build)
pnpm build:server # Bundle the Node server (vp pack: dist-server/, used by the Docker image)
pnpm test         # Vitest unit tests (vp test)
pnpm e2e          # Playwright end-to-end tests
pnpm lint         # Oxlint only; lint:fix fixes
pnpm format       # Oxfmt only; format:check does not write
```

### Code Quality

- All code must pass TypeScript strict checks (`vp check`, type-aware)
- Oxlint must pass without errors; do not add new warnings
- Oxfmt formatting must be applied (the pre-commit hook does it)
- Follow established architectural patterns

## 16. Contribution and Enforcement

### Code Review

- All changes require code review
- Review for architectural compliance
- Verify French language accuracy for UI elements
- Ensure type safety and performance considerations

### Standards Evolution

- Propose changes through GitHub issues
- Update documentation when patterns evolve
- Maintain consistency across the codebase
- Document new patterns and conventions

---

This document serves as the authoritative guide for code quality in the Dreadcast Simulator project. When in doubt, follow the existing patterns in the codebase and consult the team for clarification on edge cases.
