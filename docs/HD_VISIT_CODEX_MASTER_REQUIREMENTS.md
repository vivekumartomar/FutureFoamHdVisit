# HD Visit — Codex Master Requirements & Implementation Plan

> Current update — 27 November 2026: this original roadmap is retained for traceability. The owner has since authorized the full application and selected application-managed accounts, the React/TypeScript/Vite and Fastify/Prisma stack, and local development image storage. See [implementation status](IMPLEMENTATION_STATUS.md) and [current decisions](OPEN_QUESTIONS.md#implementation-update--27-november-2026) for executed checks and remaining gates. Unused proposed libraries below were not implicitly approved or adopted.

**Status:** Draft for clarification and implementation  
**Source of truth:** `FRS_Future_Foam_HD_Store_Visit_Q3_Technologies_14 Oct 26_V1.0_new.pdf` (103 pages, v1.0, 14 Oct 2026)  
**Product:** Future Foam HD Store Visits  
**Approved base stack:** React.js, Node.js, MySQL  
**Proposed additions (confirm):** TypeScript, Vite, Fastify, Prisma, Ant Design, React Hook Form + Zod, TanStack Query, Vitest, Playwright

> **Codex instruction:** Treat the FRS as authoritative for screen behavior, labels, field definitions, roles, validation messages, and acceptance criteria. This file is the implementation roadmap, not a replacement for the FRS. Never invent missing business rules. Track unresolved questions in `docs/OPEN_QUESTIONS.md`. Do not silently expand scope.

## 1. Business goal and scope

Build a responsive web portal for authorized Future Foam users to manage stores, capture store visits, record product stock/pricing and sample conditions, upload visit images, and administer users according to role and store assignments.

### Roles and data access

| Role | Stores visible | Visits visible | User administration |
|---|---|---|---|
| Administrator | All stores | All visits | Full CRUD |
| Sales Manager | Stores created by manager, stores assigned to reporting Sales Reps, and unassigned stores | Visits of visible stores | No |
| Sales Representative | Directly assigned stores and unassigned stores | Visits of visible stores | No |

**Important:** Enforce record filtering and authorization on the **backend**, not just in React. An unassigned store is visible to all authorized users. Sales Manager can assign reps on **Add Store** but must not see/edit the Users assignment on **Edit Store**. Sales Rep can select Sales Representatives when adding a store. Confirm edge-case authorization for editing/deleting shared unassigned stores.

## 2. Screen inventory and FRS mapping

| ID | Screen / modal | FRS pages | Key behavior |
|---|---|---|---|
| AUTH-01 | Login | 7–10 | User ID/password, required tooltip, authentication failure, redirect to Store List |
| SHELL-01 | App shell/navigation/logout | 11–15 | Logo, header, collapse sidebar, role menus, logout confirmation; profile inert |
| STORE-01 | Store listing | 16–20 | Search/reset, single yellow selection, actions, column hover sort/visibility |
| STORE-02 | Add Store | 21–29 | Store Number, Address, City, State Code required; optional Sales Rep multi-select |
| STORE-03 | Edit Store | 30–34 | Prefill and validation; role-specific assignment field |
| STORE-04 | View Store Visits | 35–37 | Filter visit grid to selected store; empty state |
| STORE-05 | Delete Store | 38–40 | Confirmation, delete behavior and messages per FRS |
| VISIT-01 | Visit listing | 41–48 | Grouped columns, horizontal scroll, actions, search/reset, column controls |
| VISIT-02 | Add Visit | 49–56 | Date <= today; six stock items and prices; install products; sample conditions; comments |
| VISIT-03 | View Images | 57–61 | Per-visit image gallery, previous/next, delete with confirmation |
| VISIT-04 | Upload Image | 62–66 | gif/jpg/png/bmp/jpeg, max 10 MB, validation, attach to selected visit |
| VISIT-05 | Edit Visit | 67–71 | Prefilled visit data, validation, save changes |
| VISIT-06 | Delete Visit | 72–74 | Confirmation, removal and refresh |
| USER-01 | User listing | 75–78 | Admin only, search/selection/grid controls |
| USER-02 | Add User | 79–85 | User ID, User Level, Country required; optional User Name; manager Reps multi-select |
| USER-03 | Edit User | 86–90 | Admin only, prefilled values, conditional Reps behavior |
| USER-04 | Delete User | 91–94 | Admin only, confirmation and refresh |
| ROLE-01 | Sales Manager differences | 95–99 | Role-based menus, filtering, Add/Edit Store differences |
| ROLE-02 | Sales Representative differences | 100–103 | Direct assignments and unassigned visibility |

**Screen fidelity:** Match supplied FRS screenshots (including grouped grid headers, modal layouts, field ordering, yellow row selection, and exact success/error strings). Screens in the FRS are reference designs, not a license to omit specified behavior.

## 3. Global interaction rules

- Required field: after blur, empty mandatory input gets a red border; hover shows **“This field is required.”**
- Login/Add/Edit/Save/Upload disabled until mandatory inputs are valid.
- One selected row at a time; selected row yellow; record-dependent actions enabled only when applicable.
- Search executes on Search button; Reset clears criteria and restores default list; exact search fields follow each screen's placeholder.
- Modal Cancel and X discard unsaved changes; success closes modal and refreshes affected grid.
- Column header hover reveals menu: ascending/descending sorting and column visibility; all visible by default. Hiding a major grouped column hides all its children.
- Sidebar collapse retains active page; logout uses Yes/No confirmation.
- Profile name/image are display-only; password recovery is outside FRS scope.
- Do **not** add visit-grid pagination merely for convenience; FRS explicitly does not specify it.
- Use precise messages and field lengths from the corresponding FRS section; field lengths are explicitly marked for stakeholder confirmation.

## 4. Domain rules

### Stores
- Required: Store Number (numeric, FRS says length 20), Address, City, State Code.
- Optional: multiple Sales Representative assignments.
- Model store-to-representative assignment as many-to-many.
- Track `created_by` to support Sales Manager's created-store visibility.
- Store Visits action passes store context to the Visit listing.
- Confirm duplicate Store Number handling and deletion policy before implementation.

### Visits
- Every visit belongs to one store.
- Visit Date must be today or earlier, validated both client-side and server-side.
- Six **FRS-named** In-Store Stock Products, each with in-stock boolean and price; do not invent names; copy labels from the FRS screen/field tables.
- Installed-product values: Life Proof, Tempur, Step Ahead.
- Deck Boards and Swing Arm: `No`, `Yes`, `Broken`.
- Optional Comments.
- Unspecified numeric values default to 0; booleans display Yes/No in listings.
- Images belong to a specific visit and are never mixed with other visits.

### Images
- Allowed extensions: gif, jpg, png, bmp, jpeg; maximum file size 10 MB.
- Validate extension, actual file type, size, and authorization server-side; generate safe storage names.
- Viewer supports previous/next and deleting the current image with confirmation.
- Storage choice (local disk vs object storage) and image lifecycle require confirmation.

### Users
- Admin-only CRUD. User ID, User Level, Country mandatory; User Name optional.
- Roles: Administrator, Sales Manager, Sales Representative (map labels exactly to FRS UI).
- Country code must be uppercase and valid per FRS.
- Selecting Sales Manager reveals optional multi-select of reporting Sales Representatives.
- Password creation is **outside** Add User modal; define secure provisioning before building authentication.

## 5. Proposed architecture

```text
hd-visit/
├── apps/
│   ├── web/                      # React + TypeScript + Vite
│   │   └── src/
│   │       ├── app/              # routing, providers, layouts
│   │       ├── features/         # auth, stores, visits, images, users
│   │       ├── components/       # grids, modals, forms, alerts
│   │       ├── services/         # typed API client
│   │       └── styles/
│   └── api/                      # Node + TypeScript + Fastify
│       └── src/
│           ├── modules/         # auth, users, stores, visits, images
│           ├── plugins/         # auth, validation, database
│           ├── middleware/      # role and record authorization
│           └── server.ts
├── packages/
│   └── shared/                   # shared schemas, types, enums
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── docs/
│   ├── OPEN_QUESTIONS.md
│   ├── SCREEN_MATRIX.md
│   ├── API_CONTRACT.md
│   ├── DATABASE_DESIGN.md
│   └── TEST_MATRIX.md
├── .env.example
├── README.md
└── package.json
```

Recommended: npm workspaces, ESLint, Prettier, strict TypeScript, feature-oriented modules, environment-based configuration, OpenAPI schema, structured logs. Avoid a premature microservices architecture.

## 6. Proposed data model (subject to field-level FRS verification)

- `users`: id, user_id (unique), user_name, role, country_code, password_hash or external_identity_id, status, created_at, updated_at.
- `manager_representatives`: manager_user_id, representative_user_id; composite unique key.
- `stores`: id, store_number (unique decision pending), address, city, state_code, created_by, created_at, updated_at.
- `store_representatives`: store_id, representative_user_id; composite unique key.
- `visits`: id, store_id, visit_date, comments, created_by, created_at, updated_at, installed-product values, sample conditions.
- `visit_stock_items`: visit_id, product_code, in_stock, price; unique (visit_id, product_code). Seed six product codes from FRS, not assumptions.
- `visit_images`: id, visit_id, original_name, stored_name, mime_type, size_bytes, storage_key, uploaded_by, created_at.

Use foreign keys, appropriate indices on assignments/store/visit dates, and decimal types for monetary values. Password hashes must never be returned in APIs. Decide hard delete versus soft delete with business owners.

## 7. Proposed API contract (draft; finalize after FRS field mapping)

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/v1/auth/login` | Authenticate |
| POST | `/api/v1/auth/logout` | End session |
| GET | `/api/v1/auth/me` | Current user and role |
| GET/POST | `/api/v1/stores` | Authorized list/create |
| GET/PATCH/DELETE | `/api/v1/stores/:id` | Authorized read/update/delete |
| GET | `/api/v1/stores/:id/visits` | Visits for selected visible store |
| GET/POST | `/api/v1/visits` | Authorized list/create |
| GET/PATCH/DELETE | `/api/v1/visits/:id` | Authorized read/update/delete |
| GET/POST | `/api/v1/visits/:id/images` | List/upload visit images |
| GET/DELETE | `/api/v1/visits/:id/images/:imageId` | View/delete one image |
| GET/POST | `/api/v1/users` | Admin-only list/create |
| GET/PATCH/DELETE | `/api/v1/users/:id` | Admin-only read/update/delete |
| GET | `/api/v1/users/sales-representatives` | Role-appropriate rep picker |

Return consistent JSON envelopes, machine-readable validation errors, and correct 401/403/404/409 statuses. Apply filtering in database queries, including record-by-ID endpoints and image access. Do not expose inaccessible records through search, counts, or relationships.

## 8. Security and nonfunctional baseline

- TLS in production; secret management and separate dev/staging/prod environments.
- Argon2id/bcrypt password hashing if local credentials; secure HttpOnly cookies and CSRF protection for cookie sessions, or carefully managed tokens if JWT is chosen.
- Rate-limit login; generic authentication failure; no credentials in logs.
- Validate all inputs server-side; parameterized queries via ORM; safe file upload MIME verification and content handling.
- Prevent IDOR: enforce role/store visibility for **every** read/write and file request.
- DB migration strategy, backups, rollback, health endpoint, error logging, audit trail decision.
- Accessibility: labels, keyboard operation, focus management in modals, clear errors.
- Responsive behavior and browser support to be confirmed; desktop FRS layouts are the baseline.

## 9. Implementation milestones and acceptance gates

### Phase 0 — Specification and design freeze
1. Read FRS pages 1–103 and inspect screen figures.
2. Create a row-by-row screen/field/validation/action/role matrix with FRS page references.
3. Extract all exact messages, six stock product names, table column labels, and delete constraints.
4. Resolve `OPEN_QUESTIONS.md`; approve UI library, auth, deployment and image storage.
5. Define data model and OpenAPI contract; sign off before coding.

**Gate:** no undocumented business decisions; traceability from FRS acceptance criteria to tests.

### Phase 1 — Repository and foundations
1. Bootstrap React/Vite/TS and Fastify/TS workspace.
2. Configure MySQL/Prisma, migrations, seeds, lint/format/test scripts.
3. Add CI checks and `.env.example` (never commit secrets).
4. Implement common layout, shared grid, modal, form and notification primitives.

**Gate:** clean local startup, database migration, lint/build/tests passing.

### Phase 2 — Authentication and roles
1. Implement secure credential provisioning and login/logout/session endpoints.
2. Implement route guards and server authorization policy.
3. Implement sidebar visibility and store filtering for all three roles.
4. Add integration tests for cross-role record access.

**Gate:** unauthorized access blocked even via direct API calls.

### Phase 3 — User management
1. Admin listing, add/edit/delete modals and confirmations.
2. Manager-to-representative mapping and conditional Reps selection.
3. Validate country codes, required fields, role restrictions.

**Gate:** FRS user-management acceptance tests pass.

### Phase 4 — Store management
1. Store list and grid interactions.
2. Add/edit/delete store; Sales Rep multi-select and manager edit restriction.
3. Store-to-visits navigation and no-data state.
4. Test assignment filtering and unassigned stores for each role.

**Gate:** store workflows match FRS and role matrix.

### Phase 5 — Store visits
1. Visit listing with grouped headers, search, sorting, visibility controls.
2. Add/edit forms with six stock items, prices, installed products, conditions and comments.
3. Enforce date <= today, numeric defaults, correct labels/messages.
4. Delete and associated-store filtering.

**Gate:** visit acceptance criteria and role visibility pass.

### Phase 6 — Visit images
1. Upload with extension/MIME/size checks.
2. Viewer with navigation and delete confirmation.
3. Image ownership/access tests and cleanup behavior.

**Gate:** upload and gallery scenarios pass, including invalid files.

### Phase 7 — QA, UAT and release
1. Unit/API/integration/E2E tests; verify against every FRS acceptance criterion.
2. Visual comparison with FRS screenshots and stakeholder walkthrough.
3. Security review, backup/restore test, production configuration.
4. Staging UAT, defect fixes, release checklist, deployment and monitoring.

**Gate:** signed-off UAT, repeatable deployment and rollback.

## 10. Test matrix essentials

- Login: empty fields, incorrect credentials, correct credentials, logout cancel/confirm.
- All listings: selected row, button enable/disable, search/reset, sort, show/hide columns, grouped column behavior.
- Store: required fields, length/format, create/edit/cancel/delete, multiple assignments, role-based edit fields.
- Visibility: Admin all; manager created/reporting/unassigned; rep direct/unassigned; inaccessible record ID denied.
- Visits: past/today/future dates, missing prices default to zero, Yes/No display, sample `No/Yes/Broken`, edit/delete.
- Images: allowed formats, forbidden format, >10 MB, no images, navigation, delete current, cross-visit access denied.
- Users: admin-only, manager Reps selector, country validation, user-role changes and reporting relationships.
- Full end-to-end journey: login → create user/relationship → create store → assign rep → create visit → upload/view/delete image → logout.

## 11. Questions requiring confirmation

1. **Authentication:** Where do initial user passwords come from, since Add User excludes password creation? Existing SSO/LDAP/AD, imported users, or separate admin provisioning?
2. **Deployment:** On-premises Windows/Linux, cloud, or existing company server? What environments and domain/HTTPS setup?
3. **Image storage:** Local filesystem/shared drive, S3/Azure Blob, or another service? Backup and retention policy?
4. **UI fidelity:** Must screens match the FRS pixel-for-pixel, or can modern responsive styling be used while preserving behavior?
5. **Database:** New MySQL database or migration/integration with existing Future Foam data? Is historical import needed?
6. **Store uniqueness/deletion:** Is Store Number globally unique? What happens when deleting a store that has visits/images?
7. **Authorization edge cases:** May all roles edit/delete unassigned stores? May a rep assign a store to other reps? Can managers delete reps' stores?
8. **Field standards:** Confirm FRS-proposed lengths, price precision/currency, country/state validation and timezone.
9. **Browser/mobile:** Desktop only or mobile/tablet required? Supported browsers and accessibility target?
10. **Acceptance:** Who approves FRS deviations and UAT? Is there a deadline and development team size?

## 12. First Codex task — copy/paste prompt

```text
We are building the Future Foam HD Visit application.
Read docs/HD_VISIT_CODEX_MASTER_REQUIREMENTS.md and the source FRS PDF in docs/reference/ completely, including screenshots, field tables, role rules and acceptance criteria.

Stack: React.js frontend, Node.js backend, MySQL database.
Proposed: TypeScript, Vite, Fastify, Prisma, Ant Design. Do not substitute technologies without asking.

TASK 1: SPECIFICATION AUDIT ONLY. Do not implement business screens yet.
1. Create docs/SCREEN_MATRIX.md with every screen, field, type, required flag, length, validation, button, exact message, and FRS page reference.
2. Create docs/ROLE_PERMISSION_MATRIX.md with API and UI permissions, including store visibility rules.
3. Create docs/DATABASE_DESIGN.md and docs/API_CONTRACT.md as proposals.
4. Create docs/OPEN_QUESTIONS.md for ambiguities; distinguish FRS facts from proposed decisions.
5. Create docs/TEST_MATRIX.md mapping FRS acceptance-criteria IDs to tests.
6. Report inconsistencies and the proposed implementation order.

Do not invent stock-product labels or unspecified business rules. Wait for my approval before generating the application scaffold.
```

## 13. Second Codex task — after approval

```text
Using the approved HD Visit requirements and architecture documents, bootstrap the monorepo with apps/web, apps/api, packages/shared and Prisma/MySQL. Create environment examples, README setup instructions, lint/format/test/build scripts, migrations, health check, and a simple React app shell. No fake production data and no business-feature implementation until Phase 1 is reviewed. Run available checks and report their exact results and remaining blockers.
```

## 14. Definition of done

A feature is done only when: UI matches FRS behavior, server-side authorization and validation exist, persistence works, error/success messages match, unit/integration/E2E tests cover acceptance criteria, lint/typecheck/build pass, and reviewer signs off. Do not declare the entire project complete until all screens and FRS acceptance criteria are traced and verified.
