# ATLAS

ATLAS is a private, Philippines-first personal operating system. Its Today dashboard brings tasks, finances, goals and career follow-ups into one daily plan. Each account owns its records. Money is stored in integer centavos and displayed in pesos. Daily views use Asia/Manila and weekly reviews run Monday through Sunday.

## Find a workflow

| Area                    | Routes                                                                                                   | What you can do                                                                                                                        |
| ----------------------- | -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Daily planning          | `/dashboard`, `/tasks`, `/goals`, `/career`                                                              | Plan around available capacity, schedule tasks, use Focus mode, track milestones and manage job applications in table or Kanban views. |
| Money and debt          | `/money/accounts`, `/money/transactions`, `/money/transfers`, `/money/budget`, `/money/runway`, `/debts` | Record and reconcile balances, review spending and runway, and track debt payments.                                                    |
| Reflection and trends   | `/reviews`, `/history`, `/history/patterns`, `/timeline`, `/signals`                                     | Review the week, compare historical metrics, explore associations and trace events across domains.                                     |
| Knowledge and decisions | `/knowledge`, `/decisions`                                                                               | Revisit knowledge with spaced repetition and track decisions through their outcomes.                                                   |
| Capture and analysis    | `/capture`, `/analyst`                                                                                   | Turn inputs into proposals for review and ask questions grounded in personal records.                                                  |
| Account and retrieval   | `/onboarding`, `/search`, `/settings`, `/settings/activity`                                              | Set up an account, find records, inspect activity and manage privacy, MFA, offline storage and reminders.                              |

The app also supports installation as a PWA, user-scoped offline caches, queued writes and server-generated exports. The public landing page and sign-in screens are available before connecting a database.

## Run locally

Use Node.js 22 (the CI version) and npm. From a fresh checkout in PowerShell:

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Open [localhost:3000](http://localhost:3000). If the public Supabase settings are missing, private pages redirect to the setup-aware login page. To use the signed-in workflows, configure a development Supabase instance and restart the dev server.

For a disposable local instance, start Docker and run:

```powershell
npm run supabase:start
npm run supabase:reset
```

The reset recreates the local database and applies the migrations. Set the local API URL and publishable key in `.env.local`, then sign up through the app. For fictional sample data, run [seed.sql](supabase/seed.sql) in local Studio after creating a development user. It targets the earliest profile.

## Configuration

Use [.env.example](.env.example) for baseline settings. Keep secret values in the local environment or deployment secret store.

| Settings                                                                            | Purpose                                                                                                                                                           |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`                  | Connect the app to Supabase Auth and the owner-scoped database.                                                                                                   |
| `NEXT_PUBLIC_APP_URL`                                                               | Set the application origin for the environment. The local default is `http://localhost:3000`.                                                                     |
| `SUPABASE_SERVICE_ROLE_KEY`                                                         | Server-only administrative operations, including account deletion and reminder delivery.                                                                          |
| `OPENAI_API_KEY`                                                                    | Server-side AI features. Apply the corresponding migrations for quotas and usage tracking. Model selection lives in `src/lib/ai/models.ts`.                       |
| `ATLAS_ANALYST_V2`                                                                  | Set to `1` to enable the V2 route. Provider access also depends on its server-side policy. See the [Analyst release notes](docs/analyst-intelligence-release.md). |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET` | Web-push configuration and authenticated reminder delivery. Only the public VAPID key belongs in the browser.                                                     |

## Code map

ATLAS uses Next.js 16 App Router, React 19, strict TypeScript, Tailwind CSS 4 and Supabase Auth/PostgreSQL. See [package.json](package.json) for versions and scripts.

- `src/app/` contains the landing, public auth and signed-in route groups, auth callback and API handlers. `src/proxy.ts` handles request-level session and assurance checks.
- `src/components/` contains the shared shell, UI primitives and feature interfaces. `src/lib/` contains domain calculations, validation, server reads, mutations and integrations.
- `supabase/` contains the schema history, pgTAP tests, seed and scheduler snippet. `public/sw.js` implements the service worker.
- Tests live beside the TypeScript code, with shared setup in `src/test/` and browser workflows in `e2e/`. See [AGENTS.md](AGENTS.md) for change-specific entry points and invariants.

## Validation and deployment

| Check                     | Command or prerequisite                                                                                                                                                                                                                                          |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CI quality checks         | Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`.                                                                                                                                                                                         |
| Markdown formatting       | Run `npx prettier --check README.md AGENTS.md CLAUDE.md` for these guides. `npm run format:check` checks the whole repository.                                                                                                                                   |
| Database behavior and RLS | Run `npm run supabase:test` against the migrated disposable local stack.                                                                                                                                                                                         |
| Browser workflows         | Run `npx playwright install chromium`, then `npm run test:e2e -- --project=chromium` or select `--project=mobile`. Authenticated specs require dedicated test credentials (`E2E_EMAIL`, `E2E_PASSWORD`); some integration specs have additional opt-in fixtures. |

[CI](.github/workflows/ci.yml) runs quality checks on pushes to main and pull requests. The Chromium E2E job runs on manual dispatch. For Vercel and Supabase deployment, apply migrations, configure origin and Auth callback URLs, and verify signed-in flows in the target environment. [vercel.json](vercel.json) schedules daily reminders. Task reminders have a separate [Supabase scheduling snippet](supabase/snippets/schedule_task_reminders.sql).

## Further reading

- [Architecture](docs/architecture.md), [database](docs/database.md) and [security](docs/security.md)
- [Universal Capture](docs/universal-capture-2.md), [multimodal capture](docs/multimodal-capture.md) and [Analyst data access](docs/analyst-intelligence-data-access.md)
- [Next Best Action](docs/next-best-action.md), [Atlas Graph](docs/atlas-graph.md) and [weekly insight](docs/weekly-insight.md)
- [Testing fixtures](docs/testing.md), [deployment](docs/deployment.md) and [design QA](design-qa.md)

The [MVP status](docs/mvp-status.md) and [intelligent roadmap](docs/intelligent-roadmap.md) record dated milestones. Use the current routes, migrations and CI runs to establish implementation and verification status.

![Career applications in desktop and mobile Kanban views](career-kanban-comparison.png)
