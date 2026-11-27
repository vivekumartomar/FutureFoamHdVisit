# Implementation Plan

> Phase 1 requirements and architecture audit — 10 November 2026. Status: review required; no application code or migrations authorized. Source: original FRS v1.0 (14 October 2026), 103 pages, in `docs/reference/`, read in full including embedded screen figures. Page references below are PDF/printed pages (they agree). Figure IDs retain the FRS numbering, even where section numbers differ. **FRS fact** means specified behavior; **proposal** means architecture awaiting approval; **open** means unresolved. The user's React + TypeScript, Node + Fastify, new MySQL + Prisma, exact FRS UI, and solo developer decisions supersede older proposed-stack language. Authentication, deployment, and image storage remain open.

## Current execution status — 27 November 2026

The user has authorized complete application implementation. The historical Task 2/Task 3 stop gates below no longer limit that authorized work. Follow [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) and the dated decision update in [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) for current results and remaining gates. No unanswered decision is treated as approved, and production deployment remains undecided.

## Audit outcome and architecture

Phase 1 is a documentation-only audit. Read both supplied guides and all 103 pages of the original FRS, including the embedded figures; no additional screen reference files were supplied. The FRS covers 19 screen groups in the guides plus separate logout/image-delete dialogs and their states, documented in SCREEN_MATRIX. TEST_MATRIX enumerates every source AC occurrence, retaining duplicate identifiers with occurrence labels.

Approved: React.js + TypeScript, Node.js + Fastify, new MySQL + Prisma, exact FRS UI, solo developer. Proposed: one TypeScript monorepo with apps/web, apps/api, packages/shared, Prisma schema/migrations and documentation. Use feature modules in a single Fastify service; no distributed-service architecture is needed. Browser → typed API → authentication adapter/role and store policy → domain service → Prisma/MySQL; image service uses a provider-neutral storage adapter. Keep database entities, external identity and UI DTOs separate.

Supporting tooling (Vite, package manager, grid/UI library, form/query/test libraries) requires review; do not infer Ant Design approval. No hosting or auth provider has been selected. API_CONTRACT and DATABASE_DESIGN are reviewable proposals, with explicit blocked decisions.

## Ordered work and review gates

Phases below describe future work; **Task 2 is the next user approval gate**. They supersede the older master's conflicting phase labels. Work sequentially as a solo developer; no parallel agents or separate teams assumed. No dates or effort estimates are invented.

| Order | Module / deliverable | Dependencies and decisions | Required gate / evidence |
|---|---|---|---|
| 1 — current audit | Eight docs, source/AC/screen inventory, role predicate, schema/API proposals | Supplied guides + FRS | Owner reviews audit and open decisions; approve Task 2 explicitly |
| 2 — scaffold | After approval, workspace, strict TS, scripts, React foundation, Fastify health endpoint, env example/setup docs; choose supporting tooling | Q20; portable config; no speculative auth implementation | Clean install, typecheck/lint/build and health smoke check; no credentials committed |
| 3 — persistence foundation | Prisma model/migration draft, new local MySQL, six-product seed, transactions | Q04/Q05/Q07/Q08/Q11/Q18 affect migration finalization; do not execute unapproved referential policy | Review SQL; clean-database migration/seed and integrity checks; no historical import assumed |
| 4 — UI foundation | FRS shell expanded/collapsed, modal/grid primitives, required feedback and button states | Q16/Q20; labels/palette based on source; no modern redesign | Visual comparison of shell and one compact modal; agree baseline before scaling components |
| 5 — identity and authorization | Provider integration, identity → User mapping, secure sessions/login/logout, server store predicate and picker gates | Q03/Q15; auth must protect CRUD before exposure | Login/logout LG/CS cases + direct API bypass tests; no production insecure stub |
| 6 — users/reporting | Admin listing, forms, conditional Reps, country, role changes; delete only after policy | Q05/Q07/Q08/Q12/Q13 | AU/EU/UL/DU tests, relationship/permission changes and visual review |
| 7 — stores/assignments | List/search/sort/column visibility, Add/Edit, rep pickers, manager Edit restriction; delete after policy | Identity/reporting, Q04/Q06/Q08/Q14/Q19 | SL/AS/ES/DS and SM/SR visibility tests; selected-store navigation; race-safe uniqueness |
| 8 — visits | Grouped grid, horizontal scroll, selected-store view, Add/Edit, numeric defaults, date checks, deletion | Stores; Q01/Q02/Q04/Q09/Q11/Q14/Q17 | SV/VL/AV/EV/DV, role visibility and grouped-header visual comparisons |
| 9 — images | Single file upload, protected viewer/bytes, navigation, confirmation, cleanup | Visits; Q04/Q10/Q18 | VI/UI + size/type/IDOR/cleanup tests; gallery state refresh |
| 10 — UAT/release | Complete source traceability, visual sign-off, end-to-end workflow, restore/rollback and hosting setup | Q15–Q19 resolved as needed; approved deployment | All required checks, owner UAT approval, tested backups/deployment/rollback; then release authorization |

Scaffold approval may allow steps 2/4 while schema or identity decisions remain pending; it does not authorize business assumptions. Proposed auth interface must not make protected endpoints publicly accessible. Database integration/migrations in Task 2 depend on explicit schema decisions; unresolved deletion policy is not an excuse to run a guessed cascade migration.

## Suggested first development slice after approval

Start with the portable workspace, health endpoint and FRS shell with expanded/collapsed navigation plus one reviewed modal/grid primitive. Keep authentication as an interface until provider approval; use isolated test fixtures for visual review, not a production authentication bypass. The first complete business slice is **authorized Store – List read/search/selection and selected-store visit navigation**, backed by all three visibility predicates and direct API tests, once identity and relationship fixtures exist. This validates the shared grid, exact shell, policy and database query path before adding mutation forms. User/reporting maintenance then supplies real assignments for store CRUD. Do not build visit creation until store and Sales Rep binding Q01/Q02 is resolved.

## FRS → screen → API → database → test traceability

API paths use `/api/v1` prefix; all are proposals in API_CONTRACT. Table AC ranges include duplicate occurrences noted in TEST_MATRIX. Global behavior is also covered by G and VF test groups.

| FRS section/pages | Screen | API operation(s) | Database / boundary | Acceptance / supplemental tests |
|---|---|---|---|---|
| §3 pp.5–6 | All forms/listings | All validation, list/write contracts | Shared validation and transaction policy | G-01–03; VF-01 |
| §4.1 pp.7–10 | AUTH-01 | logical login; GET auth/me | User + auth adapter; provider schema TBD | LG-AC-01–04; SEC-06 |
| §5 pp.11–15 | SHELL-01/02 | auth/me, logical logout | Auth/session adapter | CS-AC-01–04 |
| §6.1.1 pp.16–20 | STORE-01 | GET stores | Store + StoreRepresentative + ManagerRepresentative | SL-AC-01–05 + second 04; G-02/03 |
| §6.1.2 pp.21–29 | STORE-02 | POST stores; GET lookups/store-representatives | Store, StoreRepresentative, User | AS-AC-01–06; G-04/05 |
| §6.1.3 pp.30–34 | STORE-03 | GET/PATCH stores/:id; picker | Store, StoreRepresentative | ES-AC-01–04; SEC-03 |
| §6.1.4 pp.35–37 | STORE-04 | GET stores/:id/visits | Store → Visit | SV-AC-01–02; G-11 |
| §6.1.5 pp.38–40 | STORE-05 | DELETE stores/:id | Store and approved dependent lifecycle | DS-AC-01–03; G-13 |
| §6.2.1 pp.41–48 | VISIT-01 | GET visits | Visit, Store, User attribution, stock, image count | VL-AC-01–05 + second 05; G-02/11 |
| §6.2.2 pp.49–56 | VISIT-02 | POST visits | Visit + VisitStockItem + StockProduct; Q01/02 | AV-AC-01–05; G-06–08 |
| §6.2.3 pp.57–61 | VISIT-03/03D | GET images list/bytes; DELETE image | VisitImage + protected storage | VI-AC-01–04; G-10; SEC-05 |
| §6.2.4 pp.62–66 | VISIT-04 | POST visits/:id/images | VisitImage + storage adapter | UI-AC-01–04; G-09; SEC-05 |
| §6.2.5 pp.67–71 | VISIT-05 | GET/PATCH visits/:id | Visit + stock rows | EV-AC-01–04; G-06–08 |
| §6.2.6 pp.72–74 | VISIT-06 | DELETE visits/:id | Visit and approved image lifecycle | DV-AC-01–03; G-13 |
| §6.3.1 pp.75–78 | USER-01 | GET users | User | UL-AC-01–04; G-03; SEC-01 |
| §6.3.2 pp.79–85 | USER-02 | POST users; reporting picker | User + ManagerRepresentative | AU-AC-01–06; G-05/12 |
| §6.3.3 pp.86–90 | USER-03 | GET/PATCH users/:id; reporting picker | User + ManagerRepresentative | EU-AC-01–05; G-12 |
| §6.3.4 pp.91–94 | USER-04 | DELETE users/:id | User and approved dependency policy | DU-AC-01–03; G-13 |
| §7.1 pp.95–99 | ROLE-01 | All store/visit/image operations; no user CRUD | ManagerRepresentative, Store.created_by, store assignments | SM-AC-01–07; SEC-01–04 |
| §8.1 pp.100–103 | ROLE-02 | All visible-store/visit/image operations; no user CRUD | StoreRepresentative, unassigned predicate | SR-AC-01–07; SEC-01–04 |

## Review packet and audit checks

Created files: SCREEN_MATRIX.md, ROLE_PERMISSION_MATRIX.md, DATABASE_DESIGN.md, API_CONTRACT.md, DESIGN_FIDELITY_CHECKLIST.md, TEST_MATRIX.md, OPEN_QUESTIONS.md, IMPLEMENTATION_PLAN.md. Existing guides and original PDF remain unchanged.

Documentation verification: source AC occurrence inventory checked against TEST_MATRIX (including duplicate IDs); all screen families and source figures mapped; all six stock names/nine numeric fields/exact message strings recorded; traceability links each functional section through API/database/tests; unresolved behavior is listed with affected gate. No application tests, visual regression passes, builds or migrations can be claimed at this stage.

Review first: Q01/Q02 visit context/attribution; Q03 auth; Q04/Q05 deletion; Q06/Q07 permission/reporting consequences; Q08/Q11 schema and numeric semantics; Q12/Q13/Q17 textual/visual conflicts. Deployment and storage remain deliberately open until their respective modules.

**Stop here. Request approval for these documents and Task 2 (project scaffold); do not generate application code until the user approves.**
