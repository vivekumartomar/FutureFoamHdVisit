# Role Permission Matrix

> Phase 1 requirements and architecture audit — 10 November 2026. Status: review required; no application code or migrations authorized. Source: original FRS v1.0 (14 October 2026), 103 pages, in `docs/reference/`, read in full including embedded screen figures. Page references below are PDF/printed pages (they agree). Figure IDs retain the FRS numbering, even where section numbers differ. **FRS fact** means specified behavior; **proposal** means architecture awaiting approval; **open** means unresolved. The user's React + TypeScript, Node + Fastify, new MySQL + Prisma, exact FRS UI, and solo developer decisions supersede older proposed-stack language. Authentication, deployment, and image storage remain open.

## Authoritative visibility

FRS pp.5–6,95–103 overrides Admin-focused access tables in §6. Let S be a store, U the current user, assignments(S) the set of Sales Representatives, and reports(U) the manager's reporting reps.

| Role | Store predicate | Visits and images | Navigation |
|---|---|---|---|
| Administrator | All stores | All visits and their images | Store > List/Visit; Settings > Users |
| Sales Manager | S.createdBy = U OR assignments(S) intersects reports(U) OR assignments(S) is empty | Visits whose store meets that predicate; images inherit visit visibility | Store > List/Visit only |
| Sales Representative | U is in assignments(S) OR assignments(S) is empty | Visits whose store meets that predicate; images inherit visit visibility | Store > List/Visit only |

Creator visibility is a **manager-only** rule. A rep who creates a store assigned exclusively to another rep has no continuing creator exception in the FRS. Manager directly-assigned-store logic is unnecessary because only SR users can be assigned. Multiple matching assignment rows must not duplicate list results (use EXISTS).

## Action matrix

`Visible` means the record passes the predicate above. All actions require authentication. Destructive dependency handling remains Q04/Q05, not a reason to grant access to invisible records.

| Action | Administrator | Sales Manager | Sales Representative | Source / condition |
|---|---|---|---|---|
| Login, shell, logout | Yes | Yes | Yes | §§4–5; valid credentials; auth mechanism open |
| List/search/sort/show-hide stores | All | Visible | Visible | §§6.1.1,7,8; no store pagination |
| Add store | Yes | Yes | Yes | pp.20–29,96,101–103 |
| Add Store Users picker | SRs only; multiple | SRs only; multiple | SRs only; multiple | All three may assign other SRs; not restricted to manager's reports in text |
| Read/edit store details | All selected | Visible selected | Visible selected | Standard functions inherited by §§7–8 |
| Edit Store Users assignments | Yes | **No field and no API mutation** | Inherited standard behavior; confirm explicitly Q06 | pp.30–34,96–99,101–102 |
| Delete store | Selected | Visible selected; inherited | Visible selected; inherited | Standard actions; includes unassigned records under literal rules, reconfirm consequence Q06 |
| View selected store visits | All selected | Visible selected | Visible selected | §§6.1.4,7–8 |
| List/search visits | All | Visible stores | Visible stores | §§6.2.1,7–8 |
| Add visit | Yes | Visible store | Visible store | §§6.2.2,7–8; creation context Q01 |
| Edit/delete visit | Selected | Visible selected | Visible selected | Same-store association; confirmation before delete |
| View images | Selected visit with images | Same + visible store | Same + visible store | §6.2.3 |
| Upload/delete image | Selected visit | Visible selected visit | Visible selected visit | §6.2.3–4; delete current image only |
| List/read/create/edit/delete users | Yes | No | No | §6.3; §§7–8 explicitly exclude |
| Select reporting Reps for a manager | Yes; SRs only | No | No | §§6.3.2–3 |
| Profile / password recovery | No action / out of scope | Same | Same | §§3–5 |

## Backend enforcement proposal

Resolve the provider identity to an internal User and role through an auth adapter. StoreService supplies the common visibility predicate used by lists, detail queries, writes, counts, visit joins, image bytes, and picker associations. Role gates precede user-administration access. Never trust a client role, creator, store visibility, image visitId, or disabled button.

For updates/deletes, re-evaluate current visibility inside the transaction; preserve manager assignments by rejecting a manager payload containing `representativeIds` rather than silently applying it. Resolve imageId through both visitId and visible store. Do not expose arbitrary user CRUD to support pickers: return only SR id/display choices through a purpose-scoped endpoint. Store assignment changes and manager-report changes must affect subsequent access without stale permission caches.

Reject unknown field mutations and server-owned attribution. A newly created store may disappear from a rep's list after assignment to others; return creation success without inventing enduring access. Assignment replacement must be atomic. Changes to role/reporting relationships, user deletion, self-deletion and session invalidation await Q05/Q07/Q15.

## Uncertain cases requiring review

The FRS generally grants standard actions on all visible records, including shared unassigned stores; it does not explicitly prohibit manager/rep deletion. Q06 requests explicit confirmation because the earlier guides treated these as unresolved. Rep Edit Store assignment permission is inherited rather than directly illustrated. No owner-only visit permission or restriction to a manager's own reporting reps in Add Store is specified. Do not introduce either restriction silently. Multi-manager membership and role-change cleanup remain Q07. Authentication transport/session lifetime remain Q03.

Tests: SM-AC-01–07, SR-AC-01–07; supplemental SEC cases in TEST_MATRIX cover direct API bypass, visibility changes and nested image access.
