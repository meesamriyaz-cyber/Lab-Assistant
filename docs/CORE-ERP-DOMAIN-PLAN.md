# Kashmir Diagnostic Lab Core ERP

## Product boundary

Build a modular monolith for one laboratory, with branch identifiers present in the core records from the start. The first release must support the daily cycle from patient registration through authorized report release, plus basic billing and quality records. Feature modules can be enabled later without moving the app to microservices.

Clinical values and policies are laboratory-owned configuration. The application must not ship invented reference intervals, critical limits, formulas, or interpretations.

## Current code status

The starter currently implements authentication and basic role checks, branch-assigned staff, branch-scoped patient/order/result/report/billing/quality/staff/audit access, a shared versioned test catalog with analyte/range setup, order-time snapshots, specimen events, draft result entry and history, critical-result acknowledgements, reviewer release, browser print output, versioned QC control definitions with separate approval and observation review, order invoice snapshots, append-only payment/refund/reversal entries with receipt numbers, immutable report snapshots with correction history and integrity hashes, and a read-only audit feed for key workflow events. These are the first workflow slices, not a production deployment.

Core business mutations and their audit events now commit in one MongoDB transaction, requiring a replica set or sharded cluster. Next core work is retained report PDF artifacts. Branch registry, branch creation, and cross-branch staff provisioning still need a centre administration module. Production rollout also requires lab-approved catalog/tax data, access/retention review, backup restoration practice, concurrency/permission review, and printer trials.

## Module boundaries

| Module | Owns |
| --- | --- |
| Identity and access | Branch-assigned staff, roles, permissions, session and account status |
| Centre configuration | Centre identity, branch registry/provisioning, numbering, report settings, feature flags |
| Patient registry | Patient identity, demographics, contact details, duplicate review |
| Test catalog | Test/panel definitions, analytes, specimen and preparation requirements, prices, version history |
| Orders and accessioning | Requested tests, accession numbers, discounts, order lifecycle |
| Specimens | Labels, collection/receipt, rejection, recollection, aliquots and chain-of-custody events |
| Results and quality | Result values, configured ranges, QC holds, technical review, critical-value acknowledgements |
| Reports | Final report snapshots, versions, print/PDF rendering, release history |
| Billing | Invoices, receipts, payment allocations, adjustments and refunds |
| Inventory and equipment | Reagent lots, expiry, stock movement, calibration and maintenance records |
| Audit and operations | Append-only business events, backups, restore checks, health and monitoring |

Each backend module owns its routes, validation, services, and persistence changes. The React client keeps route pages and feature components separate; centre branding, navigation, locale, statuses, permissions, and feature visibility remain centralized in `client/src/config/ui.js`.

## Core records

- **Patient:** branch-scoped patient code, name, date of birth, sex as needed for configured ranges, contacts, and created-by metadata.
- **TestDefinition:** code, name, department, method, specimen instructions, turnaround, price, active state, version, and ordered analyte definitions.
- **AnalyteDefinition:** code/name, numeric/text/qualitative result type, unit, precision, allowed qualitative values, required flag, and versioned reference intervals by applicable demographics and effective dates.
- **LabOrder:** unique accession, patient identity snapshot, requester, timestamps, invoice summary, lifecycle status, and test item snapshots.
- **OrderItem:** test-definition ID and version, price snapshot, specimen requirements, and analyte snapshots. Later catalog edits never rewrite an existing order.
- **ResultValue:** entered value, unit/range snapshot, flag derived only from the selected lab-approved range, comment, entered-by/time, and prior-value history.
- **Specimen:** barcode, specimen type/container, collection/receipt times, status, rejection/recollection reason, and staff event history.
- **QualityControl:** branch, test/analyte version, material and lot, method/instrument, expected limits, validity, version, creator, independent approver, and retirement history.
- **QualityRecord:** approved control-version reference, observed value, expected-limit snapshot, pass/fail status, corrective action, independent reviewer, and validity period.
- **ReportVersion:** immutable report number/version, final result snapshot, signer, release time, correction reason when applicable, and artifact location/hash.
- **Invoice/Payment:** amount snapshot, line items, receipt number, allocations, method, reversals, and cashier history.
- **AuditEvent:** actor, action, target, timestamp, and allow-listed metadata; never store passwords, bearer tokens, result values, or unnecessary patient data in logs. Report-specific correction reasons stay in the version record.

## Workflow and rules

1. Reception registers or selects a patient, confirms demographics, and creates an order from active tests/panels.
2. The system snapshots the applicable catalog version, price, patient demographics, specimen requirements, and ranges onto the order.
3. Accessioning creates the branch/date sequence and printable specimen labels. Collection, receipt, rejection, and recollection are recorded as explicit events.
4. Technicians enter each required analyte value. Configured type/option checks run on save; numeric flags use only the order's range snapshot. Missing or rejected specimens block finalization.
5. Every active QC control definition is independently approved. Observations stay pending until a different reviewer accepts or rejects them; only an accepted passing observation valid at result-entry time satisfies the QC hold. Unresolved critical-value acknowledgements also block release. A lab-authorized reviewer signs off the complete result set.
6. Finalization creates a locked report version and audit event. Corrections create a new version with a reason; the old version remains retrievable.
7. The report is rendered for A4 printing/PDF with centre details, patient and accession details, specimen/timing, results, units/ranges/flags, methods where configured, and authorized sign-off.
8. Billing creates receipts from order price snapshots. Refunds and reversals are recorded as new events; finalized financial records are not silently overwritten.

Accession numbers use an atomic per-branch/per-day counter with a unique database index. Gaps are acceptable and numbers are never reused. Status changes follow an explicit transition map. Finalized results and report versions cannot be edited in place.

## API contract outline

All endpoints are authenticated and role-checked. Patient, order, result, report, billing, quality, staff, dashboard, and audit data are filtered by the authenticated user's branch; clients cannot choose a branch in request payloads. The test catalog is shared across branches. List endpoints use bounded pagination and consistent `{ items, page, limit, total }` responses. Mutations validate input at the API boundary and return field-level errors without exposing database internals.

| Method and route | Purpose |
| --- | --- |
| `GET/POST /api/patients` | Search/list and register patients |
| `GET/POST /api/tests` | List and create test definitions |
| `PATCH /api/tests/:id` | Version and update a test definition; deactivation is soft |
| `GET/POST /api/orders` | List and create orders with catalog snapshots |
| `PATCH /api/orders/:id/items/:itemId/specimen` | Record collection, receipt, rejection, or recollection |
| `GET /api/results` | Technician/reviewer work queue |
| `GET /api/results/:orderId` | Read one order's result workspace |
| `PATCH /api/results/:orderId` | Save draft results and append change history |
| `POST /api/results/:orderId/finalize` | Validate QC/completeness/permissions and lock a report version |
| `GET /api/reports/:orderId` | Fetch a finalized report snapshot for printing |
| `POST /api/reports/:orderId/corrections` | Create a retained, hashed, auditable report version |
| `GET /api/billing/invoices` | Retrieve order invoices |
| `GET /api/billing/invoices/:orderId` | Retrieve one invoice and its ledger |
| `POST /api/billing/invoices/:orderId/payments` | Record payment and receipt |
| `POST /api/billing/invoices/:orderId/refunds` | Record a refund against a receipt |
| `POST /api/billing/invoices/:orderId/reversals` | Record an authorized receipt reversal |
| `GET/POST /api/quality/controls` | List and submit versioned internal QC definitions |
| `PATCH /api/quality/controls/:id/review` | Independently approve or reject a control definition |
| `POST /api/quality/controls/:id/retire` | Retire a control lot with a reason |
| `GET/POST /api/quality/records` | List QC observations and record one against an approved control |
| `PATCH /api/quality/records/:id/review` | Independently accept or reject a QC observation |
| `GET /api/audit` | Authorized audit search |

## Delivery phases

1. **Catalog foundation:** analyte/result types, specimen requirements, range editor, test versioning, and order snapshots.
2. **Accession and specimen workflow:** branch/date counters, barcode labels, collection/receipt/rejection, and clear worklists.
3. **Result entry and quality:** draft values, type/range validation, QC records/holds, reviewer sign-off, critical-value acknowledgement, and locked versions.
4. **Report and billing:** A4 report/PDF, correction history, retained report artifacts, invoice/receipt print layouts, and financial reconciliation.
5. **Production pilot:** role matrix review, backup/restore rehearsal, concurrency and permission checks, printer trials, operational monitoring, staff training, and a controlled rollout.
6. **Optional modules:** analyzer integrations, purchasing and advanced stock, home collection, referral partners, patient portal, SMS/WhatsApp, multi-branch controls, and advanced analytics.

## Production gates

- Lab owner/qualified reviewer signs off catalog data, reference intervals, critical limits, calculation rules, QC policies, report text, and signer policy.
- Unique indexes, branch-scoped authorization checks, transaction-backed audit writes for core business mutations, input limits, and login rate limits are in place. MongoDB must support transactions. Backups, restore rehearsal, alerting, and retention/deletion process still need operational setup. Existing records are assigned to the configured default branch with `npm run migrate:branch-scope --workspace=server` before upgrading.
- Reports are versioned and traceable to the exact catalog/range version and reviewer.
- Legal/quality review confirms applicable establishment requirements, privacy obligations, and any accreditation scope before live patient data is used.
