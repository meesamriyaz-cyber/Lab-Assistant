# Kashmir Diagnostic Lab ERP starter

A modular monolith starter for Kashmir Diagnostic Lab. The first slice includes staff sign-in, role checks, patient registration, a test catalog, lab-order tracking, and team access management. It is a foundation for adding billing, appointments, sample workflow, inventory, reporting, and integrations as separate feature areas.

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
2. Start MongoDB with `docker compose up -d mongo` (skip if you already have MongoDB).
3. Install packages with `npm install`.
4. Create the first administrator and starter test catalog with `npm run seed`.
5. Start the API and client with `npm run dev`.
6. Open `http://localhost:5173` and sign in with the email/password from `.env`.

The API runs at `http://localhost:4000`; health check: `GET /api/health`.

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
  middleware/            Authentication, role checks, errors
  models/                User, patient, test, and order schemas
  modules/               Feature routes and controllers
  app.js                 Express app and middleware
  index.js               Process entry point
  scripts/seed.js        Initial admin and catalog seed
```

Each business area lives under `server/src/modules/<area>`; add its schema in `models/`, mount its router in `app.js`, and add its page under `client/src/pages/` as the ERP grows.

Update the firm name, navigation, labels, locale, currency, and status names in `client/src/config/ui.js`. Update the shared color and typography tokens in `client/src/styles/tokens.css`. Route pages, feature components, and the 3D scene are split into separate files.

## Initial API

All routes except health and login require `Authorization: Bearer <token>`.

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Service status |
| POST | `/api/auth/login` | Staff sign-in |
| GET | `/api/auth/me` | Current staff profile |
| GET, POST | `/api/patients` | Search/list and register patients |
| GET, POST | `/api/tests` | List catalog; administrators can add tests |
| GET, POST | `/api/orders` | List and create lab orders |
| PATCH | `/api/orders/:id/status` | Advance an order's workflow status |
| GET | `/api/dashboard/summary` | Core operational counts |
| GET, POST | `/api/staff` | List staff and create accounts (owner/admin) |
| PATCH | `/api/staff/:id/status` | Activate/deactivate a staff account |

## Important scope note

This is development boilerplate, not a production-ready clinical or financial system. Before storing real patient data, add and review your jurisdiction's privacy controls, audit trail, backups and restore process, access/session policy, encryption, retention rules, and operational security. The starter intentionally does not implement diagnostic result entry, report signing, analyzer interfaces, claims, or accounting.
