# Api Contract

> Phase 1 requirements and architecture audit — 10 November 2026. Status: review required; no application code or migrations authorized. Source: original FRS v1.0 (14 October 2026), 103 pages, in `docs/reference/`, read in full including embedded screen figures. Page references below are PDF/printed pages (they agree). Figure IDs retain the FRS numbering, even where section numbers differ. **FRS fact** means specified behavior; **proposal** means architecture awaiting approval; **open** means unresolved. The user's React + TypeScript, Node + Fastify, new MySQL + Prisma, exact FRS UI, and solo developer decisions supersede older proposed-stack language. Authentication, deployment, and image storage remain open.

## Contract status and conventions

All routes and JSON property names below are **proposals**, not FRS-defined endpoints or UI labels. Prefix `/api/v1`. Fastify validates request schemas and delegates visibility, business rules and Prisma transactions to services. Shared TypeScript DTO/schema package is proposed after approval. Never expose raw Prisma models. Authentication remains an adapter supplying internal `userId`/role; cookie/token/SSO mechanism and login payload are not approved.

IDs are opaque strings; date-only values are `YYYY-MM-DD`; timestamps UTC ISO 8601; decimals are JSON strings such as `"0.00"` to avoid floating-point loss. Store Number is a numeric-text string (Q08). Booleans map to Yes/No in grids, not string booleans in persistence. UI exact messages are in SCREEN_MATRIX M01–M26; error codes are proposed machine identifiers.

Success: `{ "data": <resource-or-array> }`; create 201, reads/updates 200. Delete proposal: 200 `{ "data": { "id": "...", "deleted": true } }` so UI can show its FRS-specific notification. Success messages remain a UI mapping, not ad hoc server prose.

Error proposal:

```json
{"error":{"code":"VALIDATION_ERROR","fields":[{"path":"stateCode","messageKey":"M06"}],"requestId":"opaque-id"}}
```

400 malformed/invalid fields; 401 unauthenticated; 403 forbidden role/field mutation; 404 missing or inaccessible record (same outward behavior to avoid enumeration); 409 unique conflict or approved dependency conflict; 413 upload too large; 415 unsupported content; 500 generic internal error. Technical codes/statuses are architectural proposals. Use only approved FRS message mappings; unspecified UI copy is Q19. `STORE_NUMBER_EXISTS` carries the submitted store number for M07, `USER_ID_EXISTS` maps to M22, invalid auth to M02. Do not leak SQL, secrets, paths, or inaccessible record details.

## Query and listing rules

`GET /stores?search=...` searches City, State, Address, Store Number; `GET /visits?search=...` searches City, State, Address only; `GET /stores/:storeId/visits?search=...` preserves store context even on Reset. Matching (contains/exact, case/accent handling) is Q14. Proposed optional `sortBy=<allowlisted-column-key>&sortDirection=asc|desc`; validate keys and never interpolate arbitrary SQL. Stable id tie-breaker is proposed; default order is Q14. Group header sorting semantics need Q14; do not invent an aggregate value to sort a group.

**No pagination parameters/envelope for store, visit or Users grids. No Users search.** Sorting/visibility are available on all three listings; visibility is a UI concern and does not widen backend data access. Pagination exists only for the Store Users assignment dropdown, with proposed `page`/`pageSize` and response `{data:[{id,label}],meta:{page,pageSize,total}}`; values/default page size require Q14. Refresh returns page 1 and preserves selected IDs across pages. Reps picker pagination is not specified.

## Routes and authorization

`V` means store visibility predicate in ROLE_PERMISSION_MATRIX, applied in database queries to every record route and nested association.

| Method | Route | Payload / result | Policy; FRS screen |
|---|---|---|---|
| GET | /auth/me | CurrentUser | Authenticated; shell/role menus |
| POST | /auth/login | **Reserved logical operation**; transport/payload TBD Q03 | FRS credential UI only; AUTH-01 |
| POST | /auth/logout | **Reserved logical operation**; session termination TBD Q03 | Authenticated; SHELL-02 |
| GET | /stores | query above → StoreSummary[] | All roles; V; STORE-01 |
| POST | /stores | StoreCreate → Store | All roles; server creator; STORE-02 |
| GET | /stores/:storeId | Store | V; STORE-03 |
| PATCH | /stores/:storeId | StorePatch → Store | V; manager assignments forbidden; STORE-03 |
| DELETE | /stores/:storeId | deletion result | V; dependency policy Q04; STORE-05 |
| GET | /stores/:storeId/visits | VisitSummary[] | V for parent and children; STORE-04 |
| GET | /visits | query above → VisitSummary[] | V via store; VISIT-01 |
| POST | /visits | VisitCreate → Visit | V for chosen store; context Q01/Q02; VISIT-02 |
| GET | /visits/:visitId | Visit | V; VISIT-05 |
| PATCH | /visits/:visitId | VisitPatch → Visit | V; no store reassignment; VISIT-05 |
| DELETE | /visits/:visitId | deletion result | V; images policy Q04; VISIT-06 |
| GET | /visits/:visitId/images | ImageMetadata[] | V; selected visit only; VISIT-03 |
| POST | /visits/:visitId/images | multipart `file` (one) → ImageMetadata | V; VISIT-04 |
| GET | /visits/:visitId/images/:imageId | Protected image bytes with actual Content-Type | V and image.visitId match; VISIT-03 |
| DELETE | /visits/:visitId/images/:imageId | deletion result | V and parent match; VISIT-03D |
| GET | /users | User[] | Admin only; no search/paging; USER-01 |
| POST | /users | UserCreate → User | Admin only; USER-02 |
| GET | /users/:userId | User | Admin only; USER-03 |
| PATCH | /users/:userId | UserPatch → User | Admin only; USER-03 |
| DELETE | /users/:userId | deletion result | Admin only; Q05; USER-04 |
| GET | /lookups/store-representatives | page/pageSize → SR choices with page metadata | All roles for Add; authorized Edit except manager; STORE-02/03 |
| GET | /lookups/reporting-representatives | SR choices, no specified paging | Admin only; USER-02/03 |

Purpose-scoped lookup paths replace the master guide's ambiguous `/users/sales-representatives`: non-admins need SR choices without gaining user administration. Expose only internal id and necessary display label, not all account fields. Exact picker label format Q14.

## Payload and response definitions

Notation `?` means optional. Server-owned fields are rejected in request payloads. Unknown properties rejected. PUT is not proposed. PATCH omitted fields retain previous values; if an assignment array is supplied it replaces the set atomically; `[]` removes assignments. Blank optional numeric input is normalized to zero by the client/server adapter as required by FRS; explicit blank/null numeric values normalize to zero, malformed nonnumeric values fail. No undocumented trimming, uppercasing, negative-number restriction or rounding policy is approved.

| DTO | Fields |
|---|---|
| CurrentUser | id, userId, userName?, role (A/SM/SR); no passwords/tokens/identity secrets |
| StoreCreate | storeNumber:string, address:string, city:string, stateCode:string; representativeIds?:string[] (default empty) |
| StorePatch | Optional subset of StoreCreate; required store fields cannot become empty; manager must not send representativeIds; rep assignment edit Q06 |
| StoreSummary | id, storeNumber, address, city, stateCode |
| Store | StoreSummary + representativeIds (omit for manager Edit context); timestamps if needed; no unrelated user details |
| VisitCreate | storeId:string (**binding open Q01**), visitDate:date; stockItems?:StockItemInput[]; installedProducts?:{lifeProof?,tempur?,stepAhead?}; sampleConditions?:{deckBoards?,swingArm?}; comments?:string; Sales Rep attribution Q02, no speculative request field |
| StockItemInput | productCode: one of six DATABASE_DESIGN codes; inStock?:boolean default false; price?:decimal default 0 |
| VisitPatch | Optional visitDate, stockItems, installedProducts, sampleConditions, comments; **storeId and creator immutable**. If stockItems supplied, proposal requires six unique codes, updated atomically; no ambiguous array merge |
| Visit | id, storeId, visitDate, stockItems (all six), installedProducts, sampleConditions, comments, salesRep display attribution pending Q02 |
| VisitSummary | Visit plus store:{storeNumber,city,stateCode}, salesRep display pending Q02, imageCount (proposed for View Images enablement); no hidden-store data |
| ImageMetadata | id, visitId, originalName, mimeType, sizeBytes, createdAt; no filesystem/storage key; authorized bytes URL derived from IDs |
| UserCreate | userId:string, userName?:string, userLevel:A/SM/SR, country:string, representativeIds?:string[] only for SM |
| UserPatch | Optional subset of UserCreate; User Id editable per p.89; role/report cleanup Q07, identity linkage Q03 |
| User | id, userId, userName, userLevel, country; representativeIds when SM; grid maps roles to A/SR/SM |

Store and User validations use SCREEN_MATRIX lengths and exact rules. Reject non-SR assignment IDs server-side. Store Number duplicate check applies across all stores without returning hidden-store content; exact duplicate message remains FRS-required. Country validity reference set Q12. Assignment-set race behavior and actor deletion await approved policy.

### Visit validation details

Create must bind exactly one authorized store; this is a data contract requirement, **not approval to add a missing store UI control**. Q01 blocks this feature. All six stock entries are returned; omitted create entries are completed with defaults. Reject duplicate/unknown product codes. Nine numeric fields use decimal semantics proposed as DECIMAL(10,2), sign/range/rounding Q11. Missing visit date is M01, future date/nonnumeric M13 except unresolved role-message conflict M26. `No|Yes|Broken` are the only sample conditions; default No. Comments max source length 500. Date evaluation uses the approved business timezone once Q09 is resolved, never the browser's untrusted clock alone.

### Image validation and storage boundary

Validate authenticated visible visit before saving; match extension, actual file content and detected MIME for gif/jpg/png/bmp/jpeg; max 10 MB (decimal vs binary Q10). Stream with size cap, use a generated storage key and safe original-name metadata, handle truncated uploads and rollback. MIME checking/safe filenames are security proposals from master requirements, not new FRS UI. `StorageAdapter` logical operations put/read/delete are provider-neutral. Download rechecks V and image parent. No public bucket or local-directory serving bypass. Stable image order proposal createdAt,id; final-image behavior and order Q10. No bulk upload, image editing, search or pagination added.

## Review gates

Approve payload names, DTO shapes, statuses, decimal encoding and lookup route separation with architecture. Resolve Q01/Q02 before visit create; Q03 before auth; Q04/Q05/Q07 before destructive and role mutations; Q09–Q14 before respective validation/UI details. API descriptions are ready for review, not implementation-ready substitutes for these decisions.
