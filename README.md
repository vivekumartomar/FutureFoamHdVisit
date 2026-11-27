# Future Foam HD Store Visits

React + TypeScript + Vite, Node + Fastify, and MySQL + Prisma. The application now has real local-account login, server-side sessions, role-filtered Stores and Visits, user/reporting administration, and protected visit-image upload/view/delete. The normal entry point is `/login`; scaffold preview routes are no longer exposed.

**Pending:** the owner has not yet chosen whether deleting a store/visit should be blocked by dependent records or delete them too. Store, visit and user deletion remain gated until that answer. Deployment, production image storage, exact visual sign-off and release acceptance remain open. See [implementation status](docs/IMPLEMENTATION_STATUS.md) and the historical [Phase 1 audit](docs/IMPLEMENTATION_PLAN.md).

## Run locally

Use Node 22.19+ on the 22.x line or Node 24.x, npm 10+, and a running MySQL 8 development service. The root `.env` is private and ignored; do not overwrite an existing configured file.

```sh
npm ci
# On a new checkout only:
cp .env.example .env
# Edit DATABASE_URL to point to your new dedicated MySQL database.
npm run db:migrate:deploy
npm run db:seed
npm run user:password -- --bootstrap --user-id admin --name Administrator --country IN
npm run dev
```

The administrator command prompts privately for a password and confirmation (12–128 characters). It does not print/store plaintext passwords or create default/demo credentials. Bootstrap is allowed only when no Administrator exists. Choose your actual User ID/name/country instead of the example values above.

- Application/login: <http://127.0.0.1:5173/>
- API liveness: <http://127.0.0.1:3001/api/v1/health>
- Database readiness: <http://127.0.0.1:3001/api/v1/health/ready>

`npm run dev` generates Prisma Client, builds the shared workspace and runs shared/API/web watchers. Stop with Ctrl+C. The Vite development proxy forwards `/api` to the local API. An optional `apps/web/.env` can override `API_PROXY_TARGET`; credentials must never be put in `VITE_*` variables.

### Provision another user's password

Create the account using Settings → Users, then run the separate privileged local command:

```sh
npm run user:password -- --user-id <existing-user-id>
```

This sets/resets the password and revokes that user's existing sessions. Password fields are deliberately absent from the FRS Add/Edit User forms. There is no self-service password recovery or email integration.

## New database setup

Create a dedicated database/account using your local MySQL administrator if they do not already exist:

```sql
CREATE DATABASE hd_visit_dev;
CREATE USER 'hd_visit_dev'@'127.0.0.1' IDENTIFIED BY '<local-development-password>';
GRANT ALL PRIVILEGES ON hd_visit_dev.* TO 'hd_visit_dev'@'127.0.0.1';
```

Set the root `DATABASE_URL` to `mysql://hd_visit_dev:<percent-encoded-password>@127.0.0.1:3306/hd_visit_dev`, using the host/account configured on your server. Standard MySQL connection URLs are supported; query-string options are rejected instead of silently ignored. The Prisma MySQL connector uses the official MariaDB adapter with UTC database timestamps. Visit dates are DATE values, evaluated against **Asia/Kolkata** as approved.

The application migration is additive. Foreign keys use RESTRICT so data is never automatically cascaded by MySQL. The six FRS product rows are the only seed data. No user accounts, credentials, stores or visits are seeded. Review [prisma/README.md](prisma/README.md) before creating future migrations.

```sh
npm run db:validate
npm run db:migrate:status
npm run db:check
```

## Implemented behavior

- Login with the FRS fields, masking, required-field feedback and exact invalid-credentials message; real session revocation on logout.
- Administrator access to all records and Users; managers see created/reporting/unassigned stores; representatives see directly assigned/unassigned stores. The API applies these rules on every record/image request.
- Store create/edit, multi-representative assignment, search/reset, single yellow row selection, sorting, column visibility and selected-store visit navigation. Managers cannot view/change assignments while editing.
- Visit create/edit with six named stock items, prices, installed-product values, No/Yes/Broken sample conditions, comments, decimal defaults and no future dates. Main Add Visit has the **owner-approved Store selector**; selected-store visits keep their context. Sales Rep displays the signed-in visit author.
- Image upload with extension/signature/size checks; private image bytes; previous/next navigation and confirmed deletion. Development files use `.local/uploads` (ignored) or `IMAGE_DIRECTORY`. Production storage/retention remains pending.
- Admin-only user forms, case-insensitive unique User IDs, uppercase ISO country codes, and multiple reporting representatives. Incompatible assignments must be removed before changing a user's role. Historical records and the last Administrator are protected.
- No pagination on Stores/Visits/Users grids; no search on Users. Only the Store Users picker is paged. Source labels, grouped columns, dialogs and messages are retained; unresolved source conflicts remain documented for visual review.

## Verification

```sh
npm run check
```

This runs tools/shared/API/web typechecks, ESLint, Prettier, unit/UI tests and the production build. Integration tests are deliberately opt-in and skipped in a plain `npm test` run.

For a MySQL account allowed to create disposable `hd_visit_test_*` databases:

```sh
npm run test:integration
npm run test:e2e
```

Those suites create/drop their own unique schema. Browser tests use Playwright and installed Google Chrome (`channel: chrome`); screenshots are saved in `.local/qa`.

For a restricted local account, an explicit guarded alternative uses the **empty development application database**:

```sh
HD_VISIT_TEST_USE_APP_DATABASE=1 npm run test:integration
HD_VISIT_TEST_USE_APP_DATABASE=1 npm run test:e2e
```

This mode refuses to run if users already exist or NODE_ENV is production. It creates random test-only identities and removes only its fixture IDs/prefixes afterward; migration history and the six FRS products remain. Run the two suites sequentially and before bootstrapping a real Administrator. Once real application data exists, set `HD_VISIT_TEST_DATABASE_URL` in the private environment to a separate, migrated, empty test database. The test runner then uses that schema with the same zero-users guard and scoped cleanup, without needing CREATE DATABASE privileges. No test-mode authentication bypass is part of the application.

## Production configuration boundary

Build with `npm run build`; run the compiled API with `npm run start:api`. NODE_ENV=production requires an HTTPS `APP_ORIGIN` and an explicitly selected storage configuration; authentication cookies then use Secure + HttpOnly + SameSite=Lax. Mutations require a server-issued CSRF token and reject unexpected origins. The default API host is loopback. Login is rate-limited; passwords use salted Argon2id and opaque session tokens are stored as hashes.

Production storage has no automatic default. The current local provider can be explicitly selected with `IMAGE_STORAGE_DRIVER=local` plus a private `IMAGE_DIRECTORY` only after that production choice is approved; other providers require an implementation of the storage interface.

Serving the web build, TLS/reverse proxying `/api`, image persistence/backups, secrets, monitoring and release/restore procedures must be decided with the deployment environment. This repository is not published, and a successful build is not a production-readiness or exact-pixel-fidelity sign-off.

## Workspace

```text
apps/web/          React login, guarded routes, FRS screens, grid/modal/form components and UI tests
apps/api/          Fastify sessions, role/record policy, CRUD/image routes and API tests
packages/shared/   DTOs, exact FRS labels/messages, product/role/country definitions
prisma/            MySQL schema, reviewed migrations and six-product seed
scripts/           Database check, private password provisioning and integration runner
test-support/      Guarded database fixtures and cleanup
e2e/               Real Chrome/MySQL end-to-end workflow
docs/              Original FRS, audit packet, decision updates and implementation status
```
