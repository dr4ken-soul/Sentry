# Sentry durable persistence contract for the shipped Vercel deployment


> **Historical research — 2026-12-14. Superseded before implementation by the operator decision to use Supabase Postgres. Neon remains a researched alternative only. The shipped production runtime is Vercel React Router with Supabase; Cloudflare/D1 remains portable compatibility.**

**Research date:** 2026-12-14  
**Repository inspected:** `/root/Sentry` (read-only; this file is the only write)  
**Decision:** Use **Neon Postgres through Vercel Marketplace** for Sentry's durable production database. Do not use the current per-instance SQLite file, and do not make D1 the primary Vercel database.

## Executive decision

Sentry is deployed as a React Router v7 Node serverless function on Vercel (`react-router.config.ts` uses `vercelPreset()`). The deployed database must therefore be an external, managed Postgres service, not local SQLite and not a Workers binding.

The simplest fit is the **Vercel-native Neon integration**:

- Neon is a Vercel Marketplace native integration. Vercel can provision and configure it, bill it through the Vercel account, and inject the connection variables into the Sentry project.[1][2]
- The native integration creates a Neon account/project if needed, or puts a new project in the `Vercel: <team-name>` Neon organization. It injects `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` (direct), plus legacy `POSTGRES_*` variables.[5]
- The Free plan has enough capacity for a hackathon: 100 projects, 100 CU-hours per project/month, 1 GB Postgres storage per project (20 GB account total), and 5 GB public egress per project/month.[9]
- For Vercel Fluid Compute, Neon currently recommends **`pg` (node-postgres)** with Vercel platform pooling. `@neondatabase/serverless` is the HTTP/WebSocket alternative and is appropriate for edge or single-request-isolation runtimes, but it is not the current default recommendation for a Node Vercel Fluid deployment.[6]

**Production-retention caveat:** the free tier is suitable for the hackathon, but Sentry's 30-day backup/deletion promise is not established merely by selecting a database plan. Neon Free currently advertises only six hours or 1 GB of instant-restore history and one snapshot; Supabase Free has no automatic backups; D1 is seven days on Workers Free and 30 days on Workers Paid. Public documentation also does not state that a provider immediately cryptographically erases an individual user's rows from every backup after an owner deletion. Before representing the 30-day promise publicly, obtain provider terms/confirmation or implement a bounded, encrypted, application-controlled backup lifecycle.

## A. Durable Postgres options on Vercel

### Comparison

| Option | Direct create/provision page | Connection exposure after provisioning | Serverless driver recommendation | Marketplace provisions for a team? | Hackathon/free-tier facts |
|---|---|---|---|---|---|
| **Neon** | [Vercel Marketplace Neon](https://vercel.com/marketplace/neon) (Install); direct Neon creation: [Neon Projects](https://console.neon.tech/app/projects) → **New Project** | Vercel native integration sets `DATABASE_URL` (pooled/PgBouncer) and `DATABASE_URL_UNPOOLED` (direct), plus raw `PG*` parts and legacy `POSTGRES_*` variables.[5] In direct Neon use, **Connect** exposes a standard URL; pooled URL has `-pooler` in the hostname. | For this Vercel Node/Fluid app: `pg` + pooled `DATABASE_URL`, optionally Vercel's `attachDatabasePool`.[6] `postgres` (Postgres.js) is also supported and works well with a transaction-pooler URL. Use `@neondatabase/serverless` for HTTP one-shot queries, edge, or strict single-request isolation; its `neon()` function is the simple HTTP form.[6][7] | **Yes.** The native integration creates a Neon account/project when needed, configures the Vercel project, and manages billing through Vercel. Linking an existing Neon account is a separate preview-branching mode.[4][5] | Free: 100 projects, 100 CU-hours/project/month, 1 GB/project storage, 5 GB egress/project/month, scale-to-zero after 5 minutes.[9] |
| **Supabase** | [Vercel Marketplace Supabase](https://vercel.com/marketplace/supabase) (Install); direct Supabase creation: [New Project](https://supabase.com/dashboard/new/_) | Marketplace syncs `POSTGRES_URL`, `POSTGRES_PRISMA_URL`, `POSTGRES_URL_NON_POOLING`, `POSTGRES_HOST`, `POSTGRES_POOLER_HOST`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DATABASE`, and Supabase API/auth variables.[10][12] It can also mint short-lived Vercel-issued database tokens instead of using the DB password.[10] | For transient serverless connections, use the **shared pooler in transaction mode** with `postgres`/`pg`; Supabase's own serverless guide shows `postgres` with `{ prepare: false }`, and the transaction pooler generally requires prepared statements to be disabled.[11][13] `supabase-js` is the HTTPS/REST option and can use Vercel-issued database-token access.[10][11] | **Yes.** The Vercel-native integration creates a Supabase project as a Vercel Storage resource, bills it through Vercel, and syncs variables. The Supabase organization is associated with the Vercel team.[10][12] | Free: 2 active projects, 500 MB database, shared CPU/500 MB RAM, 5 GB egress; free projects pause after one week of inactivity and automatic backups are not included.[14] |
| **Vercel Postgres (now Neon)** | There is no new Vercel Postgres product/dashboard to choose. Vercel says **“Vercel Postgres is no longer available”**; existing instances moved to Neon in December 2024. New projects must use Marketplace Postgres integrations.[1] | Same Neon variables for a migrated/Neon-backed resource. | Same Neon guidance above. | Same Neon native integration above. | Same Neon provider limits above; Vercel itself does not add a separate database free tier. |

### What “Marketplace provisions a database for a team without extra setup” means

Vercel's native integration workflow is: open the Marketplace integration, choose **Install**, accept/select a billing plan, choose a region and database name, select **Create**, then connect the resulting resource to one or more Vercel projects and environments.[3] The integration injects credentials as environment variables automatically.[2] The installation belongs to the Vercel team, not only to the teammate who installed it, and the provider dashboard can be opened through Vercel SSO.[3]

For Neon specifically, choose **Create New Neon Account**, not **Link Existing Neon Account**, if the goal is the simplest one-dashboard setup. The former creates/provisions a database and injects variables; the latter is principally the Neon Previews integration that creates a branch per preview deployment.[4][5]

## B. Neon specifics

### Exact creation pages

- **Create inside the Vercel deployment workflow (recommended):** [https://vercel.com/marketplace/neon](https://vercel.com/marketplace/neon) → **Install** → **Create New Neon Account** → choose plan/region/name → connect the Sentry project/environments.[4][5]
- **Create directly in Neon:** [https://console.neon.tech/app/projects](https://console.neon.tech/app/projects) → **New Project** → name, region/cloud, Postgres version → **Create project**. Neon's own official guide links this exact Projects page.[8]

### Connection-string formats

Neon URLs are standard PostgreSQL URLs. The components are:

- scheme: `postgresql`
- authority: `ROLE:PASSWORD@HOST`
- path: `/DATABASE`
- query: `sslmode=require&channel_binding=require`

The pooled form adds `-pooler` to the endpoint hostname. For example, the pooled endpoint host is `ep-XXX-pooler.REGION.aws.neon.tech`; the direct endpoint host is `ep-XXX.REGION.aws.neon.tech`. Both use the component form above, with the direct endpoint on port 5432 for migrations/administration.

Neon states that the pooled hostname ends in `-pooler` and is the right choice for web/serverless apps; its pooler accepts up to 10,000 client connections.[6] The Vercel native integration writes the pooled URL to `DATABASE_URL` and direct URL to `DATABASE_URL_UNPOOLED`.[5]

### `@neondatabase/serverless` usage

```ts
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL!);
const rows = await sql`SELECT * FROM policies WHERE owner_id = ${ownerId}`;
```

For a non-interactive transaction, use `sql.transaction([...])`. Use `Pool`/`Client` from the same package over WebSockets only when interactive transactions/sessions or node-postgres compatibility are required; create them inside the request handler rather than reusing them across serverless requests.[7]

For Sentry's **current Vercel Node/Fluid** deployment, prefer `pg` against the pooled URL because Neon explicitly lists that as the Vercel Fluid recommendation; reserve `@neondatabase/serverless` for edge/HTTP or single-request-isolation needs.[6]

### Marketplace availability

Yes. Neon appears as a **native Vercel storage integration** in Vercel's Marketplace and on the Postgres Marketplace filter page.[1][2] Its native integration provisions Lakebase/Neon Postgres with Vercel-managed billing and injects `DATABASE_URL` and related variables.[5]

## C. Cloudflare D1: verified backup/restore/deletion and HTTP semantics

### Backup and point-in-time recovery

For current D1 production-backend databases, **Time Travel is the backup/PITR mechanism**; it is always on and automatically creates bookmarks without requiring the operator to initiate backups.[15]

- **Workers Free:** restore any minute in the previous **7 days**.[15][16]
- **Workers Paid:** restore any minute in the previous **30 days**.[15][16]
- Restoring is destructive and overwrites the live database in place. It cancels in-flight queries/transactions. The restore returns a bookmark that can be used to undo the restore.[15]
- Restoring to one bookmark does **not** delete older bookmarks. A bookmark outside the plan retention window is not a valid restore point.[15]
- D1's separate **snapshot backup API is legacy/alpha only**. Legacy alpha hourly backups were retained for 24 hours; access to those alpha snapshot backups was removed on 2025-07-01. New production-backend databases use Time Travel instead.[22]

Therefore, there is a documented **30-day maximum on Workers Paid**, but not a single plan-independent “30-day expiry” promise. Free D1 is seven days. Cloudflare's wording is a *restore window*, not a statement that every backup object is destroyed at exactly day 30.

### Database deletion and backups

The official CLI docs establish the following:

- `cf d1 delete <database-id>` deletes a D1 database.[17]
- A deleted database can be **undeleted only within 7 days**.[17]
- After undelete, Time Travel cannot restore to a bookmark/timestamp at or before the undeletion; only later states can be restored.[17]
- Dashboard deletion is: D1 page → database → **Settings** → **Delete** → type the database name.[18]

The official docs reviewed here **do not explicitly state** whether deleting a D1 database immediately destroys every Time Travel/history object or snapshot, nor do they provide a row-level “delete this owner from all backups” API. The safe conclusion is:

1. Database deletion is recoverable through undelete for up to seven days.
2. Existing history is bounded by the 7-/30-day Time Travel retention policy, but the docs do not publish a precise purge timestamp for each backup after database deletion.
3. A row deleted from the active database can still be reconstructed from a valid Time Travel bookmark until that bookmark ages out. Thus D1 does not by itself prove irreversible erasure of one user's data immediately after an owner deletion.

This is also why D1 is a poor primary target for the exact Sentry contract: the deployed app is Node on Vercel, so D1 would require an HTTP/proxy boundary, and the deletion semantics still need a provider/legal answer.

### D1 dashboard URLs

- **Verified direct D1 list/create entry:** [https://dash.cloudflare.com/?to=/:account/workers/d1](https://dash.cloudflare.com/?to=/:account/workers/d1) → **Create Database** → name → optional location → **Create**.[18]
- **Backups/Time Travel view:** start at the same verified D1 page, select the database, and open its backup/history UI (current dashboard navigation exposes the database's backup resources). Cloudflare's official docs document Time Travel operations and the D1 entry URL, but do not publish a stable, account-independent deep URL containing the database UUID. Do not invent a UUID-bearing URL; copy the actual URL after selecting the database. The official CLI equivalents are `cf d1 time-travel get-bookmark`, `cf d1 time-travel restore`, and (legacy alpha only) `wrangler d1 backup list <DATABASE_NAME>`.[15][22]

### Can a Vercel Node app use D1 over HTTP?

Technically yes, but it is an administrative/control-plane API rather than the intended low-latency application binding.

The query endpoint is:

```http
POST https://api.cloudflare.com/client/v4/accounts/{account_id}/d1/database/{database_id}/query
Authorization: Bearer API_TOKEN
Content-Type: application/json

{"sql":"SELECT ... WHERE owner_id = ?","params":["..."]}
```

The body may instead contain a `batch` array of `{sql, params}` objects. The API accepts D1 Read/Write token permissions; other D1 management operations require the appropriate D1 Read or D1 Edit permission.[19][20]

CORS and token rules:

- **Server-to-server from a Vercel Node function:** CORS is not part of the server-side fetch contract. Keep the Cloudflare token server-only and send an `Authorization: Bearer` header with the API token.
- **Browser-to-Cloudflare direct calls:** cross-origin browser use would require the API response to permit the origin and would expose a highly privileged token to the browser. Cloudflare's documented safe pattern for browser/external-app access is a **Cloudflare Worker proxy** with bearer authentication and Hono `cors()` middleware, so the Cloudflare API token remains in a Worker secret.[20]
- Do not put `CLOUDFLARE_API_TOKEN`, `D1_ACCOUNT_ID`, or `D1_DATABASE_ID` in `PUBLIC_*` variables. Sentry would need server-only names such as `CLOUDFLARE_D1_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, and `D1_DATABASE_ID`.

Even if implemented, this adds a network hop, global Cloudflare API rate-limit considerations, token blast radius, custom CORS/CSRF work, and migration of SQLite SQL to a remote REST protocol. It is not simpler than Neon Postgres for this app.

## D. Recommended Sentry implementation

### Exact production setup

1. Open the Sentry project in the [Vercel dashboard](https://vercel.com/dashboard).
2. Open the [Neon Marketplace integration](https://vercel.com/marketplace/neon), click **Install**, and choose **Create New Neon Account**.
3. Select the **Free** plan for the hackathon (or a paid plan when the production backup contract is approved), choose a region close to the Vercel function region, and name the database `sentry-production`.
4. Connect the resource to the Sentry project for **Production**. Do not initially point Preview at the production database. Add Development if desired.
5. Verify that these exact Vercel variables exist (use Vercel's displayed connection-name prefix if a custom connection name is chosen):
   - `DATABASE_URL` — pooled URL for application traffic.
   - `DATABASE_URL_UNPOOLED` — direct URL for migrations/administration.
   - `PGHOST`, `PGHOST_UNPOOLED`, `PGUSER`, `PGDATABASE`, `PGPASSWORD` are also injected by the native integration but the app should normally use only `DATABASE_URL`/`DATABASE_URL_UNPOOLED`.[5]
6. Keep the existing server-only secrets unchanged: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `AGENT_CREDENTIAL_PEPPER`, and any approved external API secrets. Update `BETTER_AUTH_URL` and trusted origins to the production hostname.
7. Redeploy after adding/changing environment variables; existing deployments do not receive changed variables automatically.[3]

### Schema migration

The checked-in `migrations/0000_better_auth.sql` and `migrations/0001_sentry.sql` are SQLite/D1 SQL (`TEXT`, `INTEGER`, SQLite booleans, `?` placeholders). They must not be applied unchanged to Postgres.

Create Postgres migrations that:

- use `text`, `integer`, `boolean`, `timestamptz`, and Postgres UUID/native types as appropriate;
- use `$1`, `$2`, ... placeholders;
- add `owner_id` indexes;
- add foreign keys from runs/policies/agents to the auth user where appropriate, with `ON DELETE CASCADE` where linked dependent records must disappear with the owner;
- preserve explicit account-deletion behavior for records that cannot safely use cascading FKs.

Use Better Auth's official PostgreSQL/Kysely path. Better Auth supports PostgreSQL directly with a `pg` `Pool` and supports `npx auth@latest migrate` for PostgreSQL schema migration.[23][24] Because Sentry already has a custom auth configuration, rerun the CLI against the same configuration only after reviewing the generated migration; do not overwrite production tables blindly.

A minimal Better Auth change will look conceptually like:

```ts
import { betterAuth } from "better-auth";
import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 1, // keep client-side pool small; Neon provides PgBouncer
});

export const auth = betterAuth({
  // existing appName/baseURL/secret/session/cookie/social settings
  database: pool,
});
```

Better Auth's official PostgreSQL documentation shows exactly this `pg.Pool` pattern.[23]

### Application repository change

Current state that must change:

- `app/lib/persistence.ts` exports a process-global **`InMemoryRepository`**, and routes import that `repository` directly.[25]
- `D1Repository` exists in the same file but is not wired into the exported production repository.[25]
- `app/lib/auth.server.ts` opens `node:sqlite` at `/tmp/sentry/sentry.sqlite` in production. `/tmp` is scratch storage for a serverless instance, so it is not durable across invocations or instances.[25]
- `app/routes/api.health.ts` checks `process.env.DB`, not a Postgres URL.[25]

Implement a `PostgresRepository` with the same repository interface as `InMemoryRepository` and `D1Repository`:

- parameterized SQL with `$1...`;
- owner predicates on every read/update/delete;
- `JSONB` for run result/intent and policy configuration, with JSON parsing at the repository boundary;
- `timestamptz` timestamps;
- transactional account deletion;
- a module-level `pg.Pool` for the Vercel Node runtime, with a small `max` because Neon already provides PgBouncer. If using Vercel's platform-pooling helper, follow Neon's current Vercel Fluid guide and `attachDatabasePool`.[6]

Select the repository once at module load:

```ts
// Conceptual; do not silently fall back to in-memory in production.
export const repository = process.env.DATABASE_URL
  ? new PostgresRepository(pool)
  : new InMemoryRepository(); // development/tests only
```

Better still, fail startup in production when `DATABASE_URL` is absent, and use the in-memory implementation only when `NODE_ENV !== "production"`. Update `/api/health` to report `database: Boolean(process.env.DATABASE_URL)` and optionally perform a cheap `SELECT 1` readiness check.

### Owner deletion contract

The current `deleteAccount(ownerId)` in both repository implementations performs separate deletes from runs, policies, and agents. In Postgres, replace that with one transaction:

1. lock/verify the authenticated owner;
2. delete dependent rows (runs, policies, agent credentials, and any future owner-linked records);
3. delete/revoke Better Auth sessions, accounts, verification rows, and the user through the approved Better Auth deletion flow;
4. commit;
5. return success only after the transaction commits.

This gives immediate removal from the **active store** and removes linked dependent records together. It does not, by itself, prove deletion from provider snapshots. The privacy notice must describe the provider history/snapshot window honestly.

### Backup/deletion behavior to publish only after verification

For the hackathon, keep the operational contract precise:

- Active runs, policies, agents, sessions, and auth records are deleted transactionally immediately after confirmed owner deletion.
- Provider-managed history is not exposed as user-accessible history.
- The provider's documented recovery/history window is stated exactly.

For a production claim that **encrypted backups expire within 30 days**, complete one of these before publishing the promise:

1. Use a provider tier and contract whose documented retention is at most 30 days and obtain written confirmation of deletion/encryption behavior; **or**
2. Add an application-controlled backup process: encrypted exports/dumps stored in a private bucket/object store with a lifecycle rule that deletes objects no later than 30 days after creation, while ensuring the process honors deletion requests and does not create a fresh backup containing an already deleted user. Note that provider-native PITR may still retain the data independently and therefore must also be covered by the provider terms/configuration.

## Provider-specific production-retention assessment

| Provider | Native recovery/backup fact | Consequence for Sentry's 30-day statement |
|---|---|---|
| **Neon** | Free: up to 6 hours or 1 GB instant-restore history, 1 snapshot. Launch: up to 7-day history and scheduled backups; Scale: up to 30-day history.[9] | Free is suitable for hackathon durability, but its exact backup lifetime/deletion semantics need confirmation. A paid tier or controlled backup bucket should be used before promising 30-day expiry. |
| **Supabase** | Free has no automatic backups. Pro stores daily backups for 7 days; Team for 14 days; Point-in-Time Recovery is listed as an add-on/capability.[14] | Free is weaker for the production recovery requirement. Pro's 7-day daily backup window is inside 30 days, but row-level erasure from those backups and the cost of PITR need verification. |
| **D1** | Time Travel restores 7 days Free / 30 days Paid; legacy alpha snapshots retained 24 hours; database undelete window 7 days.[15][17][22] | The Paid maximum fits a “no more than 30 days” upper bound, but D1 Free does not. Official docs do not publish an immediate row-level purge or exact backup-destruction-on-database-delete guarantee. |

## URLs (dashboards first; official documentation separately)

### Direct dashboard/create pages

- Vercel dashboard: https://vercel.com/dashboard
- Vercel Postgres Marketplace filter: https://vercel.com/marketplace?category=storage&search=postgres
- Neon via Vercel: https://vercel.com/marketplace/neon
- Neon direct Projects/create: https://console.neon.tech/app/projects
- Supabase via Vercel: https://vercel.com/marketplace/supabase
- Supabase direct New Project: https://supabase.com/dashboard/new/_
- Cloudflare D1 list/create: https://dash.cloudflare.com/?to=/:account/workers/d1
- Cloudflare audit logs (database create/delete/Time Travel events): https://dash.cloudflare.com/?to=/:account/audit-log

### Official documentation

- Vercel Postgres / current Marketplace guidance: https://vercel.com/docs/postgres
- Vercel Marketplace storage: https://vercel.com/docs/marketplace-storage
- Vercel native integration workflow: https://vercel.com/docs/integrations/install-an-integration/product-integration
- Vercel Neon integration page: https://vercel.com/marketplace/neon
- Vercel Supabase integration page: https://vercel.com/marketplace/supabase
- Neon Vercel-managed integration: https://neon.com/docs/guides/vercel-managed-integration
- Neon connection method/driver choice: https://neon.com/docs/connect/choose-connection
- Neon serverless driver: https://neon.com/docs/serverless/serverless-driver
- Neon project creation: https://neon.com/docs/manage/projects
- Neon pricing/limits: https://neon.com/pricing
- Supabase Vercel Marketplace: https://supabase.com/docs/guides/integrations/vercel-marketplace
- Supabase serverless drivers: https://supabase.com/docs/guides/database/connecting-to-postgres/serverless-drivers
- Supabase Postgres.js: https://supabase.com/docs/guides/database/postgres-js
- Supabase pricing/limits: https://supabase.com/pricing
- Cloudflare D1 Time Travel: https://developers.cloudflare.com/d1/reference/time-travel/
- Cloudflare D1 limits: https://developers.cloudflare.com/d1/platform/limits/
- Cloudflare D1 CLI commands: https://developers.cloudflare.com/d1/cli-commands/
- Cloudflare D1 getting started/dashboard flow: https://developers.cloudflare.com/d1/get-started/
- Cloudflare D1 query REST API: https://developers.cloudflare.com/api/d1/methods/query/
- Cloudflare D1 proxy Worker tutorial: https://developers.cloudflare.com/d1/tutorials/build-an-api-to-access-d1/
- Cloudflare D1 legacy backups: https://developers.cloudflare.com/d1/reference/backups/
- Cloudflare D1 audit logs: https://developers.cloudflare.com/d1/observability/audit-logs/
- Better Auth PostgreSQL: https://better-auth.com/docs/adapters/postgresql
- Better Auth database/migrations: https://better-auth.com/docs/concepts/database

## Sources

1. Vercel, “Postgres on Vercel”: https://vercel.com/docs/postgres
2. Vercel, “Storage on Vercel Marketplace”: https://vercel.com/docs/marketplace-storage
3. Vercel, “Add a Native Integration”: https://vercel.com/docs/integrations/install-an-integration/product-integration
4. Vercel Marketplace, “Neon for Vercel”: https://vercel.com/marketplace/neon
5. Neon, “Connecting with the Vercel-Managed Integration”: https://neon.com/docs/guides/vercel-managed-integration
6. Neon, “Choosing your connection method”: https://neon.com/docs/connect/choose-connection
7. Neon, “Neon serverless driver”: https://neon.com/docs/serverless/serverless-driver
8. Neon, “Manage projects”: https://neon.com/docs/manage/projects
9. Neon, “Pricing”: https://neon.com/pricing
10. Supabase, “Vercel Marketplace”: https://supabase.com/docs/guides/integrations/vercel-marketplace
11. Supabase, “Serverless drivers”: https://supabase.com/docs/guides/database/connecting-to-postgres/serverless-drivers
12. Vercel Marketplace, “Supabase for Vercel”: https://vercel.com/marketplace/supabase
13. Supabase, “Query Postgres with Postgres.js”: https://supabase.com/docs/guides/database/postgres-js
14. Supabase, “Pricing & Fees”: https://supabase.com/pricing
15. Cloudflare, “Time Travel and backups”: https://developers.cloudflare.com/d1/reference/time-travel/
16. Cloudflare, “D1 Limits”: https://developers.cloudflare.com/d1/platform/limits/
17. Cloudflare, “D1 CLI commands”: https://developers.cloudflare.com/d1/cli-commands/
18. Cloudflare, “Getting started with D1”: https://developers.cloudflare.com/d1/get-started/
19. Cloudflare API, “Query D1 Database”: https://developers.cloudflare.com/api/d1/methods/query/
20. Cloudflare, “Build an API to access D1 using a proxy Worker”: https://developers.cloudflare.com/d1/tutorials/build-an-api-to-access-d1/
21. Cloudflare, “D1 audit logs”: https://developers.cloudflare.com/d1/observability/audit-logs/
22. Cloudflare, “Backups (Legacy)”: https://developers.cloudflare.com/d1/reference/backups/
23. Better Auth, “PostgreSQL”: https://better-auth.com/docs/adapters/postgresql
24. Better Auth, “Database”: https://better-auth.com/docs/concepts/database
25. Sentry repository inspection (`/root/Sentry/app/lib/persistence.ts`, `/root/Sentry/app/lib/auth.server.ts`, `/root/Sentry/app/routes/api.health.ts`, `/root/Sentry/react-router.config.ts`, `/root/Sentry/migrations/*.sql`).
