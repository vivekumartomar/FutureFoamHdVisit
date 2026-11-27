# Implementation status — 27 November 2026

The owner authorized the complete FRS application after Task 2. The application now uses real MySQL records and application-managed credentials. This supersedes the historical scaffold-only approval gate; unanswered business decisions remain pending. Nothing has been deployed or published.

## Implemented

- React/TypeScript/Vite frontend, Fastify/TypeScript API, shared contracts, Prisma/MySQL schema, migrations, seed, tooling and environment examples.
- Real `/login`, password masking and FRS validation, Argon2id password hashes, opaque server-side sessions, logout/revocation, CSRF/origin protection and login rate limiting. No demo credentials or authentication bypass.
- FRS application shell, role menus, collapsible navigation, required-field feedback, dialogs, sorting, single yellow row selection, column/group visibility and the paged Store Users picker.
- Stores: create/edit, unique digit-preserving Store Number, search/reset, representative assignments and selected-store visits. API visibility follows Administrator/Manager/Representative rules; managers cannot change store assignments.
- Visits: create/edit, six stock products, decimal/default validation, installed products, sample conditions, comments, calendar and future-date rejection. The owner approved a Store selector on the main Add Visit form and attribution to the signed-in author; store-scoped creation retains that store. Asia/Kolkata defines today.
- Images: signature/extension validation, 10,000,000-byte maximum, private local development storage, protected image reads, previous/next navigation and confirmed image deletion. Final-image deletion closes the viewer.
- Admin-only user create/edit and reporting relationships; case-insensitive User IDs, role-change dependency checks and session revocation. A separate private local CLI bootstraps the first Administrator and sets/resets existing users' passwords outside FRS forms.
- API liveness/readiness endpoints and database connection checks. Additive migrations were applied to the configured development database; six FRS products were seeded. Physical foreign keys use RESTRICT, with no automatic cascades.

The source PDF was used for labels, grouped fields, screens, notifications and source-logo crops. Local Chrome screenshots are in ignored `.local/qa/`. Exact pixel fidelity and complete FRS acceptance still require owner review; automated tests do not constitute that approval. Historical audit matrices retain the source's duplicate acceptance IDs.

## Verification performed

| Command                                                     | Result                                                                                                                                                                           |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run check`                                             | PASS: tools/shared/API/web typechecks, ESLint with zero warnings, Prettier, 49 unit/UI tests and production builds. The 9 opt-in database tests are skipped in this default run. |
| `HD_VISIT_TEST_USE_APP_DATABASE=1 npm run test:integration` | PASS: all 9 MySQL integration tests.                                                                                                                                             |
| `HD_VISIT_TEST_USE_APP_DATABASE=1 npm run test:e2e`         | PASS: one multi-step real Chrome/MySQL workflow.                                                                                                                                 |

Integration coverage includes credential failures, sessions, CSRF/origins, admin authorization, record visibility, manager assignment restrictions, duplicate identifiers, visit defaults/date/store binding, nested partial-update preservation, protected file bytes, file signatures/size, image deletion, logout, expiry and rate limiting. Browser coverage includes login, user/report creation, store assignment, navigation collapse, column hiding, calendar restrictions, visit save/edit, decoded PNG/JPEG images, gallery navigation, cancel/confirm image deletion, role restrictions and logout. The Vite private-file boundary is also exercised.

The database suites ran sequentially in an explicitly enabled, zero-users development database and clean up their fixture identities/files. They must not be run against an occupied application database. Use a separate test database after real accounts exist; see [README](../README.md). Restrictive record deletion is enabled only inside the test harness; test settings do not approve or enable it in the application.

## Remaining decisions and acceptance

1. **Dependent-record deletion:** choose whether stores with visits and visits with images are blocked or their dependents are deleted too. Store/visit/user delete endpoints currently return `POLICY_PENDING`; no business deletion policy is enabled. User dependency, self-delete and last-Administrator protections are implemented conservatively, pending lifecycle confirmation. Image deletion is available. Delete-related FRS acceptance is not complete.
2. **Production image storage and deployment:** local disk is approved for development only. Hosting, domain/TLS, production storage, backup/restore, retention and operational release requirements remain undecided. Production configuration requires an explicit storage choice and HTTPS origin; it has no automatic provider default.
3. **Visual/UAT acceptance:** confirm the target viewport/browser and source discrepancies recorded in [OPEN_QUESTIONS](OPEN_QUESTIONS.md), including Administrator/Admin wording and contradictory screenshots. The current implementation records its choices without claiming stakeholder sign-off.

No blanket claim that all FRS acceptance criteria pass is made. The historical [TEST_MATRIX](TEST_MATRIX.md) is the audit inventory, not an execution report.

## Start the app

The configured development database is migrated, but no permanent Administrator is created automatically. From the repository root, create your own account and choose a private password:

```sh
npm run user:password -- --bootstrap --user-id admin --name Administrator --country IN
npm run dev
```

Open <http://127.0.0.1:5173/> and sign in with that User ID/password. The API runs at <http://127.0.0.1:3001/api/v1/health>, with database readiness at `/api/v1/health/ready`. Verification servers were temporary; these commands start the local services. For a fresh checkout, follow the full installation/migration steps in [README](../README.md).

## Main files

| Area                 | Files/directories                                                                                                     |
| -------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Frontend             | `apps/web/src/` — session provider, protected routing, Login, Stores, Visits, Images, Users and FRS components/styles |
| API                  | `apps/api/src/auth/`, `application/`, `authorization/`, `app.ts`, `config.ts`, `database.ts`                          |
| Contracts            | `packages/shared/src/`                                                                                                |
| Persistence          | `prisma/schema.prisma`, `prisma/migrations/`, `prisma/seed.ts`                                                        |
| Local administration | `scripts/provision-user.ts`, `scripts/check-database.ts`                                                              |
| Verification         | `apps/*/test/`, `e2e/application.spec.ts`, `test-support/database.ts`                                                 |
| Setup and decisions  | `README.md`, `.env.example`, `prisma/README.md`, `docs/OPEN_QUESTIONS.md`                                             |
