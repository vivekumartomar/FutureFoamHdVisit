# Database Design

> Phase 1 requirements and architecture audit — 10 November 2026. Status: review required; no application code or migrations authorized. Source: original FRS v1.0 (14 October 2026), 103 pages, in `docs/reference/`, read in full including embedded screen figures. Page references below are PDF/printed pages (they agree). Figure IDs retain the FRS numbering, even where section numbers differ. **FRS fact** means specified behavior; **proposal** means architecture awaiting approval; **open** means unresolved. The user's React + TypeScript, Node + Fastify, new MySQL + Prisma, exact FRS UI, and solo developer decisions supersede older proposed-stack language. Authentication, deployment, and image storage remain open.

## Architecture proposal

Use one new MySQL database accessed through Prisma in the Fastify service. A modular monolith suits the solo developer: auth adapter, users/reporting, stores/assignments, visits/products, images/storage. React never connects to MySQL. API DTOs are separate from Prisma records. There is no legacy import requirement in the supplied source; any import is separate scope.

All physical types and names below are **proposed**, not executed schema. Lengths and `10,2` come from FRS pp.26,31–32,53–54,68–69,83,88 and require p.6 confirmation. Money uses fixed decimal, never floating point. New schema does not imply choosing a MySQL version/collation without review (Q08/Q18).

## Entities, keys, fields and indexes

Common proposal: primary keys `id CHAR(36)` UUID, UTC `created_at`/`updated_at DATETIME(3)` where mutable. Expose IDs as strings. Relationship IDs use the same type. Audit actors are server-resolved, never request-controlled. No `deleted_at`, account status, password hash, or identity-provider fields become mandatory until their policies are selected.

| Entity | Proposed fields and constraints | Indexes / source |
|---|---|---|
| User | id PK; user_id VARCHAR(50) NOT NULL UNIQUE; user_name VARCHAR(100) nullable; role enum A/SM/SR NOT NULL; country_code CHAR(2) NOT NULL; timestamps | Unique user_id; index(role,id); §6.3. User ID case comparison/collation Q08 |
| ManagerRepresentative | manager_user_id FK User; representative_user_id FK User; composite PK(manager_user_id,representative_user_id); created_at, created_by nullable pending audit policy | Reverse index(representative_user_id,manager_user_id); §§6.3.2–3,7. Validate manager SM, rep SR, not self |
| Store | id PK; store_number VARCHAR(20) NOT NULL UNIQUE; address VARCHAR(255), city VARCHAR(100), state_code CHAR(2), created_by FK User, timestamps; required fields NOT NULL | index(created_by,id); index(city), index(state_code) only if query plan justifies; §§6.1–7 |
| StoreRepresentative | store_id FK Store; representative_user_id FK User; composite PK(store_id,representative_user_id); created_at, assigned_by FK User proposed | Reverse index(representative_user_id,store_id); zero rows means unassigned, not a null representative |
| Visit | id PK; store_id FK Store NOT NULL; visit_date DATE NOT NULL; sales_representative_id FK User **provisional pending Q02**; life_proof, tempur, step_ahead DECIMAL(10,2) NOT NULL default 0; deck_boards, swing_arm enum No/Yes/Broken NOT NULL default No; comments VARCHAR(500) nullable; created_by FK User, updated_by FK User proposed; timestamps | index(store_id,visit_date,id), index(created_by); sales rep index if binding approved; §§6.2.2,6.2.5 |
| StockProduct | code VARCHAR(32) PK; label VARCHAR(50) UNIQUE; display_order integer UNIQUE | Six fixed rows from FRS p.46; not user-manageable master-data feature |
| VisitStockItem | visit_id FK Visit; product_code FK StockProduct; composite PK(visit_id,product_code); in_stock boolean NOT NULL default false; price DECIMAL(10,2) NOT NULL default 0 | FK product index if needed; one row per product per visit; §§6.2.2,6.2.5 |
| VisitImage | id PK; visit_id FK Visit; original_name VARCHAR(255) proposed limit Q10; storage_key VARCHAR(512) UNIQUE proposed; mime_type VARCHAR(100), extension VARCHAR(5), size_bytes BIGINT; uploaded_by FK User; created_at | index(visit_id,created_at,id); immutable metadata; §§6.2.3–4 |

Store Number uses a digit-validated **string**, not JS Number or MySQL BIGINT: a 20-digit identifier can exceed both safe JS integer range and unsigned BIGINT. This is a representation proposal, not a change to numeric UI validation. Leading zeros, numeric sorting, and canonicalization must be decided before migration (Q08). Do not conflate state with country or impose an undocumented state list.

## Product seed and relationships

| Stable proposed code | Exact FRS label | Order |
|---|---|---|
| CONTRACTOR | Contractor | 1 |
| CONTRACTOR6 | Contractor6 | 2 |
| CONTRACTOR8 | Contractor8 | 3 |
| STEP_AHEAD | Step Ahead | 4 |
| AREA_RUG_PAD | Area Rug Pad | 5 |
| BULK_FOAM | Bulk Foam | 6 |

Stock Step Ahead is distinct from Visit.step_ahead under Install Products. The service creates exactly six VisitStockItem rows in the same transaction as Visit. A composite key prevents duplicates; the service enforces completeness and rejects unknown products. Defaults normalize blank numeric values to zero without tying price to checkbox state; FRS does not require zero price when out of stock. Decimal sign/range/rounding and units remain Q11.

```mermaid
erDiagram
  User ||--o{ Store : creates
  User ||--o{ StoreRepresentative : assigned
  Store ||--o{ StoreRepresentative : has
  User ||--o{ ManagerRepresentative : manager_or_rep
  Store ||--o{ Visit : has
  Visit ||--|{ VisitStockItem : contains
  StockProduct ||--o{ VisitStockItem : identifies
  Visit ||--o{ VisitImage : contains
  User ||--o{ Visit : records
  User ||--o{ VisitImage : uploads
```

The diagram's Visit→stock minimum is a domain invariant; SQL foreign keys alone do not enforce six children. Reporting-table composite key allows many managers per rep structurally; this is provisional, not a business decision (Q07).

## Integrity, lifecycle and concurrency

Unique Store Number is an explicit FRS rule (pp.26–29,33), correcting the guides' uniqueness question. Use a database unique constraint plus application error mapping for race-safe duplicate messages. Unique User Id uses the same race-safe mechanism. Edits exclude their own identifier from duplicate checks.

Store/Visit/Image and User dependencies require a deletion policy (Q04/Q05). **Do not choose automatic cascade as a product rule.** During migration design, explicitly select FK referential actions after approval; no migration is ready while this is unresolved. Removing an assigned rep may make stores unassigned and therefore visible to all roles; this needs deliberate sign-off. Preserve creator attribution if accounts are removed, using an approved retention/anonymization model rather than deleting history accidentally.

Visit creation + six stock rows and store/report assignment replacements use transactions. Check access again during mutations and avoid partial relationship changes. Proposal: atomic conditional updates or version checking if concurrent edits matter; conflict UI Q19. Provider identity links/session tables will be designed after Q03. Do not place a speculative password column on User.

Image content is outside MySQL behind a storage interface; MySQL holds metadata. Storage writes and DB commits are not one transaction: propose staged upload, metadata commit, cleanup on failure and retryable physical deletion. Exact retention/deletion timing awaits Q04/Q10. Never serve a raw public storage key as authorization.

## Migration and operational plan (documentation only)

1. Confirm Q01–Q11 affecting schema, MySQL version/encoding/collation, and FK delete decisions.
2. Task 2 after approval: create Prisma schema and reviewed initial migration against an empty development database; seed only six products and approved bootstrap identity, never demo credentials.
3. Validate empty-DB migration, unique constraints, FK integrity, decimal round-trip and transaction rollback in integration tests. Review generated SQL before applying to staging.
4. Track Prisma migrations in source control; apply once through a release process, with separate environment credentials. No reset/destructive development commands in shared environments.
5. Agree backup/restore, image backup consistency, recovery objectives and rollback strategy before production (Q18). Prefer forward corrective migrations; test restore rather than claiming migrations can always reverse data loss.

No SQL, Prisma schema, database creation, connection or migration has been run in this audit.
