<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Working in ATLAS

Start with the [README](README.md) for setup and product routes. Follow a feature from its page or API handler into its domain module, then open its colocated tests. Use the checked-in implementation, migration chain and executable configuration to resolve discrepancies with dated plans or release notes.

| When changing                     | Start here                                                                             | Check alongside it                                                                                                 |
| --------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Navigation, auth or private pages | `src/proxy.ts`, `src/app/(app)/layout.tsx`, `src/lib/auth/`                            | Proxy prefix lists, page redirects, API status codes, session refresh and MFA assurance                            |
| A feature or form                 | Matching directory in `src/app/(app)/`, `src/components/` and `src/lib/`               | Existing Server Actions, input schemas, revalidation and empty/error states                                        |
| Tables, policies or RPCs          | `supabase/migrations/` in timestamp order                                              | Add a migration, align `src/lib/supabase/database.types.ts` and cover database behavior in `supabase/tests/`       |
| AI extraction or answers          | `src/app/api/capture/`, `src/app/api/analyst/`, `src/lib/capture/`, `src/lib/analyst/` | Model configuration in `src/lib/ai/`, schema validation, quota reservations, evidence checks and fallback behavior |
| Offline writes or notifications   | `src/lib/offline/`, `public/sw.js`, `src/lib/notifications/`                           | Replay receipts in the database, account switches, API handlers and scheduler configuration                        |

### Preserve the application contracts

- Use Server Components for initial reads and Client Components for browser state and interaction. Reuse the feature's authenticated Server Action or Route Handler for writes. Validate input at the server boundary and derive the owner from the verified session.
- Use the session-scoped Supabase client for user data. Preserve ownership and MFA checks in the database as well as the application. Keep service-role access inside the existing administrative paths.
- Store money as integer centavos. Trace account balances through opening balances, posted transactions, transfers and reconciliation adjustments. Keep transfers out of income and expense totals. Use the existing database payment logic for debt updates so concurrent writes recalculate the balance atomically.
- Use the Manila date helpers in `src/lib/dates/` for day boundaries and Monday–Sunday review weeks. Preserve milestone-derived goal progress when changing goal or task relationships.
- Keep Capture proposals reviewable before committing records. For Analyst changes, trace the specific endpoint and its tools, provider policy and response validation. V2 has its own server-side flag and policy checks.
- Scope offline data to the signed-in user and preserve replay idempotency. Check keyboard access, mobile layout, privacy mode and reduced motion when changing the shared shell or interaction patterns.

### Verify at the layer you changed

Run the nearest Vitest suite with `npm test -- path/to/file.test.ts`. Use the README validation commands for static checks, production builds, database policy tests and browser flows. For auth or data-access changes, exercise owner isolation and the applicable MFA paths. For browser changes, select the matching spec and desktop or mobile project. Report which checks ran, including any credential-gated skips. Keep formatting scoped to the files you touched.
