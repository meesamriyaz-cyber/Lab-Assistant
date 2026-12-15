# Kashmir Diagnostic Lab ERP starter

A modular monolith starter for Kashmir Diagnostic Lab. The first core workflow includes staff sign-in, role checks, patient registration, configurable tests and reportable parameters, order snapshots, specimen tracking, result entry, reviewer sign-off, approved QC control definitions and observation review, order invoices, payment receipts, refund/reversal events, versioned report corrections, and print-ready patient reports. Inventory and integrations remain separate planned feature areas.

## Stack

- React + Vite client
- Three.js scene rendered through React Three Fiber
- Node.js + Express API
- MongoDB + Mongoose
- JWT bearer authentication and role-based access checks
- npm workspaces for one-command local development

## Run locally

Requirements: Node.js 24 or newer, npm, and Docker (or a MongoDB instance).

1. Copy `.env.example` to `.env` and replace `JWT_SECRET` and the seed password.
2. Start the local MongoDB replica set with `docker compose up -d --wait mongo` (skip if you already have a transaction-capable replica set or sharded cluster).
3. Install packages with `npm install`.
4. On an existing database, run `npm run migrate:branch-scope --workspace=server` once to assign records without a branch to `DEFAULT_BRANCH_ID` (defaults to `main`). On a new database, this migration is a no-op.
5. Create the first administrator and starter catalog with `npm run seed`. Add each test's reportable parameters and lab-approved intervals from the Test catalog before ordering it.
6. Start the API and client with `npm run dev`.
7. Open `http://localhost:5173` and sign in with the email/password from `.env`.

## Demo data for local testing

Demo fixtures are synthetic and visibly labelled. Demo staff accounts only see records marked `isDemo=true`; regular staff only see non-demo records. The demo test uses a made-up analyte and reference interval that are not clinically valid.

1. In `.env`, set `DEMO_SEED_DATABASE` to the exact database name used by `MONGODB_URI` and set `SEED_DEMO_PASSWORD` to a unique password of at least 12 characters.
2. Run `npm run seed:demo`.
3. Sign in with one of these accounts. All use `SEED_DEMO_PASSWORD`:
   - `demo.owner.<branch>@kdl.test`
   - `demo.reception.<branch>@kdl.test`
   - `demo.technician.<branch>@kdl.test`
   - `demo.reviewer.<branch>@kdl.test`

The seed creates or reuses a demo-only test, patient, QC control and observation, and three orders that cover the worklist, review, and released-report screens. It refuses `NODE_ENV=production` and refuses to proceed unless the connected database name exactly matches `DEMO_SEED_DATABASE`.

## Remove demo data before rollout

The cleanup script only queries records explicitly marked `isDemo=true`; it never deletes order or receipt sequence counters. First set `DEMO_CLEANUP_DATABASE` to the exact target database name and run the dry run:

```powershell
npm run cleanup:demo
```

Review the database name and collection counts. To delete those records, pass `--confirm`:

```powershell
npm run cleanup:demo -- --confirm
```

When `NODE_ENV=production`, the script also requires `ALLOW_PRODUCTION_DEMO_CLEANUP=yes`. The exact database-name check and explicit confirmation remain required. The cleanup is repeatable; rerunning it after deletion removes zero additional records.

The API runs at `http://localhost:4000`; health check: `GET /api/health`.

Core mutations and their audit events commit in one MongoDB transaction. The API therefore refuses to start against a standalone MongoDB server. The Compose service configures a local single-node replica set and initializes it from its health check; the named volume keeps existing local data. Production MongoDB must be a replica set or sharded cluster, such as a properly configured managed cluster.

To explore the API in Postman, import `postman/Diagnostic-Centre-ERP.postman_collection.json`, then set the `email` and `password` collection variables to your seeded admin credentials. The login request stores a bearer token for the remaining requests.

## Project layout

```text
client/                 React screens and shared UI
  src/config/ui.js       Brand, navigation, labels, and formatting
  src/components/        Small components grouped by feature
  src/pages/             Route-level screens
  src/styles/tokens.css  Central color, spacing, and type tokens
server/src/
  config/                MongoDB connection
  config/branch.js       Authenticated branch scope and numbering
  middleware/            Authentication, role checks, errors
  models/                User, patient, test, and order schemas
  modules/               Feature routes and controllers
  app.js                 Express app and middleware
  index.js               Process entry point
  scripts/seed.js        Initial admin and catalog seed
  scripts/migrateBranchScope.js  Backfill branch IDs before upgrading
```

Each business area lives under `server/src/modules/<area>`; add its schema in `models/`, mount its router in `app.js`, and add its page under `client/src/pages/` as the ERP grows.

The product boundary, module ownership, records, workflow rules, API outline, and delivery phases are documented in [`docs/CORE-ERP-DOMAIN-PLAN.md`](docs/CORE-ERP-DOMAIN-PLAN.md).

Update the firm name, navigation, labels, locale, currency, and status names in `client/src/config/ui.js`. Update the shared color and typography tokens in `client/src/styles/tokens.css`. Route pages, feature components, and the 3D scene are split into separate files.

## Initial API

All routes except health and login require `Authorization: Bearer <token>`.

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Service status |
| POST | `/api/auth/login` | Staff sign-in |
| GET | `/api/auth/me` | Current staff profile |
| GET, POST | `/api/patients` | Search/list and register patients |
| GET, POST | `/api/tests` | List catalog; administrators can add tests with result parameters and QC requirements |
| PATCH | `/api/tests/:id` | Version and update a test definition |
| GET, POST | `/api/orders` | List and create lab orders |
| PATCH | `/api/orders/:id/status` | Advance order collection/processing status |
| PATCH | `/api/orders/:id/items/:itemId/specimen` | Record collection, receipt, rejection, or recollection |
| GET | `/api/results` | Read the result work queue |
| GET, PATCH | `/api/results/:orderId` | Read and save draft results |
| POST | `/api/results/:orderId/finalize` | Complete required results and release a report version |
| POST | `/api/results/:orderId/critical-ack` | Record critical-result communication |
| GET | `/api/reports/:orderId` | Read a finalized report for print or PDF |
| GET | `/api/reports/:orderId?version=1` | Read a retained report version |
| POST | `/api/reports/:orderId/corrections` | Release a corrected report version with reason and reviewer |
| GET | `/api/audit` | Search key operational events (owner/admin) |
| GET | `/api/dashboard/summary` | Core operational counts |
| GET, POST | `/api/staff` | List staff and create accounts (owner/admin) |
| PATCH | `/api/staff/:id/status` | Activate/deactivate a staff account |
| GET, POST | `/api/quality/controls` | List and submit QC control definitions for separate review |
| PATCH | `/api/quality/controls/:id/review` | Approve or reject a pending control definition |
| POST | `/api/quality/controls/:id/retire` | Retire an approved control lot with a reason |
| GET, POST | `/api/quality/records` | List QC observations and record an observation from an approved definition |
| PATCH | `/api/quality/records/:id/review` | Accept or reject a pending QC observation |
| GET | `/api/billing/invoices` | List order invoices with bounded pagination |
| GET | `/api/billing/invoices/:orderId` | Read an invoice and its immutable transaction ledger |
| POST | `/api/billing/invoices/:orderId/payments` | Record a payment and issue a receipt |
| POST | `/api/billing/invoices/:orderId/refunds` | Record a refund against a payment receipt |
| POST | `/api/billing/invoices/:orderId/reversals` | Owner/admin receipt reversal |

## Important scope note

This remains development software and is not ready for live patient data. Authenticated staff are assigned a branch, and patient, order, result, report, billing, quality, staff, dashboard, and audit queries are scoped to that branch. Test catalog definitions are shared across branches. `DEFAULT_BRANCH_ID` defaults to `main`; the current team screen creates staff only in the signed-in user's branch, so branch registry, branch creation, and cross-branch staff provisioning still need a centre administration module. Existing records need the one-time branch migration before this version is used. The core also captures catalog versions and order-time result definitions, validates configured result types and intervals, records result edits, requires authorized report release, uses separately approved versioned QC control definitions, requires a different reviewer for control and observation review, and blocks release unless each control active at result entry has a reviewed passing observation within its validity period. It stores order invoices and append-only payment/refund/reversal entries, keeps immutable report snapshots with correction reasons/reviewers/release times/SHA-256 checks, and provides a read-only audit feed for key actions. Core business mutations and their audit events now commit together in MongoDB transactions, so the database must support transactions. Reports print from the browser; signed PDF artifacts are not retained. QC control limits and instrument assignments remain laboratory-entered policy that must be approved by qualified staff. Inventory, instrument integrations, branch administration, retained report artifacts, backup/restore rehearsal, monitoring, and operational security/compliance review remain. Test methods, reference intervals, critical limits, QC control definitions, tax policy, and report authorization must be supplied and approved by the laboratory.
