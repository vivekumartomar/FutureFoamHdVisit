# Task 2 scaffold report

10 November 2026. Scope: project foundations only. User approved Task 2 subject to audit completeness; unresolved decisions were explicitly **not** approved. Task 3 has not started.

## Audit gate

All eight Phase 1 documents are present and substantive. The original PDF acceptance-ID inventory matches TEST_MATRIX: **87 occurrences / 85 distinct IDs**, including both duplicated source IDs. Screen, role, field/message, data/API proposal, fidelity, test and implementation mappings exist. Audit completeness means unresolved decisions are documented, not answered. Existing audit files and the original PDF were preserved unchanged.

## Implemented foundations

- npm workspaces: `apps/web`, `apps/api`, `packages/shared`; root lockfile, strict TypeScript and ordered shared → API → web build.
- Vite/React shell and routing fixtures matching the FRS desktop composition: dark Store/Settings sidebar, cyan title strip, profile display, active navigation, expanded/collapsed state, correct role-specific menus. No business toolbars, grids or CRUD are implemented.
- Development-only `/__preview/A/stores`, `/__preview/SM/stores`, `/__preview/SR/stores` routes; Users outlet only in the Admin fixture. These fixtures have no credentials, authenticated identity, records or business API access. Production route configuration excludes all fixtures; root is a neutral unavailable screen.
- Small brand/profile assets cropped from supplied PDF page 12, Figure 5.1-01. CSS dimensions, colors, fonts and inline SVG icon shapes remain provisional under Q16. No pixel-perfect acceptance is claimed. No real-browser screenshot or overlay review was available; UI behavior was exercised with jsdom.
- Fastify app factory separated from the server lifecycle; loopback defaults, root environment loading, validation, redacted logs, graceful shutdown and optional lazy Prisma connection.
- `GET /api/v1/health` liveness, and `GET /api/v1/health/ready` database readiness. Missing/unreachable database returns 503 without secrets or raw errors. No business or login/logout endpoint exists.
- MySQL Prisma datasource, driver adapter, model-free generated client and committed baseline migration. The baseline runs `SELECT 1` and creates **no business tables**; Prisma records applied migration history separately. No speculative identity fields, deletion cascades, domain IDs, relationships or seed data were created.
- Authentication interface only, with no implementation/session/token/SSO selection or insecure bypass. Logout is disabled in fixtures because no session exists. Deployment and image-storage integrations remain absent.
- ESLint flat config, React Hooks/refresh rules, Prettier, environment examples, ignores, editor settings, basic API/config/UI tests and local setup documentation.

## Tooling selection

npm/Vite were authorized by Task 2. Supporting scaffold choices: TypeScript 6.0.3 (within the selected TypeScript ESLint parser's supported range), React 19.3.1, Vite 8.3.7, Fastify 5.12.8, Prisma/client/adapter 7.10.1, ESLint 10.14.0, Vitest 5.1.0, Testing Library/jsdom. Exact resolved dependencies are in package-lock.json. No UI/grid, form, query library or deployment platform was selected. Prisma 7 was selected as a stable compatible version instead of the registry's Prisma 8 release-candidate tag.

Version/configuration references: [Vite runtime prerequisites](https://vite.dev/guide/), [Prisma configuration](https://www.prisma.io/docs/orm/v7/reference/prisma-config-reference), [Prisma MySQL adapter](https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/mysql), and installed Fastify/TypeScript ESLint package documentation and peer requirements. Node v22.19.0/npm 11.6.4 were used locally. Dependency installation required network permission; it completed successfully.

The [Sites skill](/Users/vivekkumar/.codex/plugins/cache/openai-curated-remote/sites/1.1.4/skills/sites/SKILL.md) was used only for its local-only workflow. No Site registration, external publication, deployment or source upload occurred.

## Verification results

| Check                                         | Actual result                                                                                                                |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Audit files + source AC inventory             | PASS: 8 documents; 87 AC occurrences / 85 unique IDs mapped                                                                  |
| Dependency install/lockfile                   | PASS                                                                                                                         |
| `npm run typecheck`                           | PASS: tools/shared/API/web                                                                                                   |
| `npm run lint`                                | PASS: zero warnings                                                                                                          |
| `npm run format:check`                        | PASS                                                                                                                         |
| `npm test`                                    | PASS: **27 tests in 3 files**, zero failures                                                                                 |
| `npm run build`                               | PASS: shared package, compiled API and Vite production output                                                                |
| `npm run check`                               | PASS: all five checks above in sequence                                                                                      |
| `npm run db:generate`                         | PASS: model-free Prisma Client generated                                                                                     |
| `npm run db:validate`                         | PASS: MySQL schema validates                                                                                                 |
| `npm run dev`                                 | PASS: all three watchers start; shared TS watcher reports zero errors                                                        |
| Local web/API/proxy HTTP smoke                | PASS: web root and fixture/main module 200; direct/proxied liveness 200; readiness 503/not_configured; business endpoint 404 |
| Compiled API smoke                            | PASS: HTTP 200 liveness on loopback; SIGTERM shutdown exits 0                                                                |
| `npm run db:migrate:deploy`                   | BLOCKED: connection URL empty; no migration applied                                                                          |
| `npm run db:migrate:status`                   | BLOCKED: connection URL empty                                                                                                |
| `npm run db:check`                            | BLOCKED as designed: root DATABASE_URL is not set                                                                            |
| Live MySQL connectivity/migration integration | NOT VERIFIED: no MySQL client/server or Docker available; no local credentials supplied                                      |
| Browser visual comparison against FRS         | NOT VERIFIED: no browser preview/control tool available; exact baseline/assets/metrics Q16 remain open                       |

The final combined `check` passed after updating lint and Fastify configuration; earlier deprecation warnings were removed. Readiness-success and failure unit/injection tests use database doubles and are not represented as live DB verification. All verification servers started for smoke checks were stopped.

## Database completion boundary

The database **configuration and migration foundation** are implemented; a live database has **not** been provisioned or migrated. README documents creating a fresh dedicated MySQL development database/user, setting root `.env`, and running validate/generate/migrate/status/check. No database defaults from the FRS proposals were silently approved. The baseline deliberately avoids all business models affected by Q01–Q11.

Use a running MySQL service plus local credentials to complete the live checks. Do not treat this report as evidence of a successful database migration. Future domain migrations require explicit review of the identity, cardinality, length/precision and referential-action decisions in OPEN_QUESTIONS.

## Commands to run locally

```sh
npm ci
cp .env.example .env
# Edit .env to point to your new local MySQL database.
npm run db:validate
npm run db:generate
npm run db:migrate:deploy
npm run db:migrate:status
npm run db:check
npm run dev
```

In another terminal: `npm run check`. For UI foundation review, open `http://127.0.0.1:5173/__preview/A/stores` (or SM/SR). No credential login is available. See README for database creation commands, optional proxy configuration and individual scripts.

## Pending gates

- Local MySQL runtime and credentials are needed to verify migration application and connectivity.
- Q03 authentication/provisioning; Q10 image storage; Q18 deployment remain open.
- Q01/Q02 visit store/representative binding; Q04/Q05 deletion; Q06/Q07 permission/reporting consequences; Q08/Q11 identifiers/numeric semantics still block their feature/schema work.
- Q12/Q13/Q17 source label/message conflicts, Q14 list/picker semantics, Q16 visual baseline/browser/responsive behavior and Q19 failure/concurrency behavior remain pending.
- This task chooses infrastructure tooling only. It does not approve API/domain proposals, protected feature implementation, production readiness or any unanswered business question.

## Created source/configuration files

Generated Prisma Client, node_modules and build artifacts are ignored and omitted from this inventory. Existing audit/source files were not modified.

```text
.editorconfig
.env.example
.gitignore
.npmrc
.nvmrc
.prettierignore
.prettierrc.json
README.md
apps/api/package.json
apps/api/src/app.ts
apps/api/src/auth/contract.ts
apps/api/src/config.ts
apps/api/src/database.ts
apps/api/src/server.ts
apps/api/test/config.test.ts
apps/api/test/health.test.ts
apps/api/tsconfig.build.json
apps/api/tsconfig.json
apps/web/.env.example
apps/web/index.html
apps/web/package.json
apps/web/src/app/ScaffoldPage.tsx
apps/web/src/app/routes.ts
apps/web/src/assets/README.md
apps/web/src/assets/frs-profile.png
apps/web/src/assets/frs-shell-brand.png
apps/web/src/layout/AppShell.tsx
apps/web/src/layout/Icon.tsx
apps/web/src/layout/ShellPage.tsx
apps/web/src/main.tsx
apps/web/src/styles.css
apps/web/test/setup.ts
apps/web/test/shell.test.tsx
apps/web/tsconfig.json
apps/web/vite.config.ts
docs/TASK_2_SCAFFOLD_REPORT.md
eslint.config.js
package-lock.json
package.json
packages/shared/package.json
packages/shared/src/index.ts
packages/shared/tsconfig.build.json
packages/shared/tsconfig.json
prisma.config.ts
prisma/README.md
prisma/migrations/20261110000000_scaffold_baseline/migration.sql
prisma/migrations/migration_lock.toml
prisma/schema.prisma
scripts/check-database.ts
tsconfig.base.json
tsconfig.tools.json
vitest.config.ts
```

## Approval gate

Stop after this scaffold. Request review and approval before Task 3. A sensible next scope is to resolve the blocking identity/schema decisions, complete live MySQL verification, and sign off the FRS shell baseline before any business feature work. Task 3 is not authorized by the Task 2 approval.
