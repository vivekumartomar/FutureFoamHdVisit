# HD Visit — Phase 1 Codex Start Guide

> Current update — 27 November 2026: the audit and scaffold are complete, and the owner subsequently authorized full implementation. Application-managed accounts and local development image storage were approved. See [implementation status](IMPLEMENTATION_STATUS.md) and [current decisions](OPEN_QUESTIONS.md#implementation-update--27-november-2026). The original planning text below is historical; unresolved deletion, production storage, deployment and acceptance decisions remain pending.

**Status:** Approved decisions recorded; specification audit pending  
**Source:** `docs/reference/FRS_Future_Foam_HD_Store_Visit_Q3_Technologies_14 Oct 26_V1.0_new.pdf`  
**Companion:** `docs/HD_VISIT_CODEX_MASTER_REQUIREMENTS.md`

## 1. Decision register

| Topic | Decision | Implementation consequence |
|---|---|---|
| Frontend | React.js | Recommend TypeScript + Vite; confirmation of supporting libraries at architecture review |
| Backend | Node.js | Recommend TypeScript + Fastify, layered API |
| Database | **New MySQL database** | Create schema from scratch, Prisma migrations, no assumption of existing records |
| Screen design | **Exact FRS design** | Match labels, form layout, grouped grids, modals, selection colors, states and messages; do not modernize or reinterpret |
| Authentication | **Undecided** | Define auth provider interface and requirements; do not implement a speculative login/password-provisioning flow |
| Deployment | **Undecided** | Use portable configuration, `.env.example`, no hosting-specific implementation |
| Image storage | Undecided | Define storage interface, leave provider selection open |

## 2. Scope and rules from FRS

- Roles: Administrator, Sales Manager, Sales Representative.
- Screen groups: login, application shell, store list/add/edit/delete/store visits, visit list/add/edit/delete, visit image upload/view/delete, user list/add/edit/delete, role-specific visibility.
- Server must enforce authorization and record visibility; hiding buttons is not sufficient.
- Sales Representatives see directly assigned and unassigned stores; managers have additional created/reporting relationships per FRS.
- Visit date cannot be in the future; six stock product fields and price inputs, installed-product values, sample conditions and comments must be reproduced exactly from the source.
- Preserve FRS-specific image format/size restrictions and exact acceptance messages.
- FRS is authoritative where this guide is incomplete; record conflicts in `docs/OPEN_QUESTIONS.md`.

## 3. Proposed repository layout

```text
hd-visit/
├── apps/
│   ├── web/                  # React, Vite, TypeScript
│   └── api/                  # Node, Fastify, TypeScript
├── packages/
│   └── shared/               # API DTOs, enums, Zod schemas (after approval)
├── docs/
│   ├── reference/            # Original FRS PDF and supplied screen references
│   ├── HD_VISIT_CODEX_MASTER_REQUIREMENTS.md
│   ├── HD_VISIT_PHASE_1_CODEX_START.md
│   ├── SCREEN_MATRIX.md
│   ├── ROLE_PERMISSION_MATRIX.md
│   ├── DATABASE_DESIGN.md
│   ├── API_CONTRACT.md
│   ├── TEST_MATRIX.md
│   ├── DESIGN_FIDELITY_CHECKLIST.md
│   └── OPEN_QUESTIONS.md
└── README.md
```

## 4. First Codex task (copy/paste)

```text
You are the technical lead for HD Visit (Future Foam HD Store Visit).

Read in full:
- docs/HD_VISIT_CODEX_MASTER_REQUIREMENTS.md
- docs/HD_VISIT_PHASE_1_CODEX_START.md
- docs/reference/FRS_Future_Foam_HD_Store_Visit_Q3_Technologies_14 Oct 26_V1.0_new.pdf
- any additional supplied screen references under docs/reference/

Confirmed decisions:
- React.js frontend, Node.js backend, NEW MySQL database.
- Exact FRS visual fidelity is mandatory; do not modernize or redesign screens.
- Authentication and deployment are NOT DECIDED. Do not invent their requirements.
- TypeScript, Vite, Fastify, Prisma and Ant Design are proposed tools, not business requirements.

TASK: PHASE 1 SPECIFICATION AUDIT ONLY. Do not scaffold application code, create tables, or build screens yet.

Deliver:
1. docs/SCREEN_MATRIX.md: each screen/modal, FRS page/figure, fields, labels, types, length, required flags, dropdown values, validations, actions, states, exact messages, and acceptance-criteria IDs.
2. docs/DESIGN_FIDELITY_CHECKLIST.md: for each screen, visible layout, dimensions when ascertainable, spacing, table/grouped headers, colors, selected row state, dialogs, navigation and responsive unknowns. Distinguish observed facts from approximations.
3. docs/ROLE_PERMISSION_MATRIX.md: roles, menu visibility, record-level visibility, create/read/update/delete and assignment rules; mark uncertain cases.
4. docs/DATABASE_DESIGN.md: proposed normalized MySQL entities, relationships, keys, indices, audit fields, and migration strategy. No SQL execution yet.
5. docs/API_CONTRACT.md: proposed REST routes, payloads, response and error patterns, pagination only where specified, auth-agnostic contract.
6. docs/TEST_MATRIX.md: map every FRS acceptance-criteria ID to test type and expected behavior.
7. docs/OPEN_QUESTIONS.md: unresolved auth, deployment, image storage, store uniqueness/deletion, permissions, numeric precision, browser support, plus any ambiguity found in the FRS. Mark each as BLOCKING or NON-BLOCKING and identify which phase it blocks.
8. docs/IMPLEMENTATION_PLAN.md: ordered modules, dependencies, review gates, and suggested first development slice.

Rules:
- Do not invent field labels, product names, UI messages, data policies, or permissions.
- Use page/figure references from the FRS.
- Do not claim pixel-perfect values if screenshots lack measurable specifications.
- Keep a traceability table from FRS section -> screen -> API -> database -> test.
- Flag any contradictions in the FRS rather than silently resolving them.
- At the end, summarize findings, decisions needed, and list created/modified files.
- STOP after documentation. Ask for approval before Task 2 (project scaffold).
```

## 5. Approval gate for Task 1

Review generated documents and verify:

- Every FRS screen and acceptance criterion has an entry.
- All stock-product names, grouped headers, required fields and UI messages match the FRS.
- Role visibility rules are enforced in the proposed backend, not merely the UI.
- New database design supports store-to-rep and manager-to-rep relationships, visits, and images.
- Authentication, deployment, and image storage remain explicitly open decisions.
- No business code or database migration has been executed.

## 6. Task 2 (only after approval)

Ask Codex to scaffold the monorepo, TypeScript build/lint/test tooling, React app shell, Node API health endpoint, MySQL connection and initial Prisma migrations. Authentication should remain an interface/stub with no insecure production bypass. Compare the initial app shell visually with the FRS before proceeding to CRUD modules.

## 7. Local prerequisites

- Git and a code editor with Codex
- Node.js LTS and npm (or approved package manager)
- MySQL 8 development instance (needed from Task 2, not Task 1)
- Original FRS PDF and screen references checked into a suitable private repository or available locally to Codex
- No real credentials committed; use `.env.example`
