# Design Fidelity Checklist

> Phase 1 requirements and architecture audit — 10 November 2026. Status: review required; no application code or migrations authorized. Source: original FRS v1.0 (14 October 2026), 103 pages, in `docs/reference/`, read in full including embedded screen figures. Page references below are PDF/printed pages (they agree). Figure IDs retain the FRS numbering, even where section numbers differ. **FRS fact** means specified behavior; **proposal** means architecture awaiting approval; **open** means unresolved. The user's React + TypeScript, Node + Fastify, new MySQL + Prisma, exact FRS UI, and solo developer decisions supersede older proposed-stack language. Authentication, deployment, and image storage remain open.

## Evidence and measurement policy

The FRS embedded screen figures were visually inspected, including validation, dropdown, sorting, visibility, calendar, image and confirmation states (pages 8–9,12–13,17,22–26,31,36,39,42–46,50–53,58–59,63–64,68,73,76–77,80–83,87–88,92,96–97). The PDF is a scaled screenshot reference, not a CSS specification. No source viewport, font assets, exact hex colors, pixel dimensions, spacing, breakpoints or device-pixel ratio is specified. Do not claim pixel perfection from these images alone. All numerical dimensions would be approximations pending Q16; no guessed px values are recorded as requirements.

Checkboxes below are **future acceptance checks**, not completed implementation checks. Observations mean visible in the source, not approved approximations. Preserve form density and original desktop composition; do not substitute modern cards or redesign the grid. Q12/Q13/Q17 handle source conflicts; explicit textual correction to Delete Visit is required even under exact fidelity.

## Shared observed visual checklist

- [ ] Match cyan/blue brand area and page-title strip, white header, dark slate left pane, compact white content grid, alternating pale rows and yellow selected row; obtain sampled palette from approved reference capture later.
- [ ] Reproduce Future Foam brand at upper left, hamburger beside sidebar, Demo Account/profile/logout at header right; active left item has lighter background/blue accent as pictured.
- [ ] Reproduce small icon-and-text toolbar buttons, pale disabled states, cyan primary Search/Reset/modal controls, thin borders and dense typography; exact font/size/line height unknown.
- [ ] Match compact vertical field rows with labels left, inputs right, modal cyan title bar, X at top right, pale body, bottom-right action buttons and dark backdrop. Source does not define backdrop-dismiss or Escape policy (Q19).
- [ ] Required invalid borders red; dark hover tooltip with error icon as pictured. Top-centered compact notification boxes and their placement should follow figures; duration unspecified.
- [ ] Hover column menus include sort icons and nested checkbox column choices; all columns initially checked. Keep horizontal/vertical grid scrollbars as shown.
- [ ] Verify modal keyboard focus, accessible labels and selected/disabled semantics alongside visual comparison; these are architecture quality proposals, not a redesign.

## Per-screen checks

| Screen | Observed composition / source figures | Checks and unknowns |
|---|---|---|
| AUTH-01 | 4.1-01–03, pp.8–9: bright blue backdrop, centered white login panel, logo above small sign-in title, stacked inputs with user/lock icons, green Login with right chevron | [ ] Empty disabled, red invalid/tooltip, masked filled, enabled green; actual page-vs-capture viewport and login failure placement open |
| SHELL-01 | 5.1-01–02 p.12: full dark sidebar and narrow icon sidebar variants; white header and cyan Stores title strip | [ ] Current page/state persists on collapse; [ ] no profile action; exact sidebar/header sizes unknown |
| SHELL-02 | 5.1-03 p.13: compact centered logout dialog over darkened current page, question icon, cyan Yes/No | [ ] M03; [ ] no changes on No; title visible as Future Foam HD Store Visits; text exact |
| STORE-01 | 5.2.1-01–02 p.17: toolbar then Search row then four-column striped grid; selected yellow record; nested Columns submenu | [ ] New/Edit/Store Visits/Delete order; [ ] search placeholder and button positions; [ ] no pagination; [ ] sort/visibility and selection |
| STORE-02 | 5.2.2-01–09 pp.22–26: narrow Add Store modal with five rows, Users chips and dropdown | [ ] Mandatory blank/invalid state; [ ] two-character tooltip; [ ] numeric tooltip; [ ] duplicate/success toast; [ ] multi-selection chips; source picker popup may extend below modal |
| STORE-03 | 5.2.3-01–02 p.31: same compact form prefilled, paged Users popup above field with arrows/page/refresh row | [ ] Edit label instead of Add; [ ] paging/refresh; [ ] selected chips retained across pages |
| STORE-04 | 5.2.4-01 p.36: Store Visits heading/toolbar/grouped grid remains present with empty body | [ ] `No data available.`; [ ] store scope maintained; no new empty-state illustration |
| STORE-05 | 5.2.5-01 p.39: compact Confirm dialog with question icon and Yes/No | [ ] M11, X cancellation, backdrop; [ ] M12 after success |
| VISIT-01 | 5.3.1-01–08 pp.42–46: wide multi-row grouped headings, toolbar above search, horizontal scrollbar at bottom; right-side comments wrap | [ ] All 23 leaf columns (5 ordinary + 12 stock + 3 install + 2 conditions + Comments); [ ] group/child hiding; [ ] View Images enablement; no invented extra Price header tier |
| VISIT-02 | 5.3.2-01–07 pp.50–53: tall scrollable modal, Visit Date on top, gray grouped sections; stock rows use Item/In Stock?/Price; numeric spinner inputs; install rows; condition dropdowns; wide Comments; Save/Cancel bottom | [ ] Calendar future dates disabled, current selection highlighted; [ ] each checkbox and product name; [ ] No/Yes/Broken options; [ ] scroll keeps all fields reachable; [ ] source form heading/capitalization conflict tracked Q17 |
| VISIT-03 | 5.3.3-01,03 pp.58–59: wider image modal over visit grid, store number in title, image centered with side cyan arrows, Delete below image | [ ] Preserve image aspect ratio (proposal); [ ] boundary arrows; [ ] selected-visit-only image; magnifier-like title icon visible but action not specified (Q17) |
| VISIT-03D | 5.3.3-02 p.58: small Confirmation dialog above viewer with question icon | [ ] M15, Yes/No; [ ] cancel retains current image; [ ] M16 |
| VISIT-04 | 5.3.4-01–04 pp.63–64: short wide Upload Image modal, one input/file-icon row, Upload/Cancel bottom right | [ ] No-file disabled, displayed filename, unsupported-format notification, valid success; no multi-file UI |
| VISIT-05 | 5.3.5-01 p.68: Add Visit structure with populated values and Edit Visit title | [ ] Existing stock/numeric/date/condition/comment data, not default resets; [ ] Save/Cancel; [ ] future dates blocked |
| VISIT-06 | 5.3.6-01 p.73: Confirm dialog shows old store-delete wording | [ ] Use **corrected M20** from pp.72–74/DV-AC-01; keep modal layout; document this intentional source-required textual deviation |
| USER-01 | 5.4.1-01–03 pp.76–77: New/Edit/Delete toolbar directly above four-column grid; hover sort and nested column chooser | [ ] No search row or pagination; [ ] A/SR/SM grid codes; [ ] selected row/disabled controls |
| USER-02 | 5.4.2-01–07 pp.80–83: four-row modal grows by Reps row below Country for Sales Manager | [ ] Required red rows, Country tooltip, role dropdown, duplicate/success messages, optional Reps; Administrator vs Admin label conflict Q12 |
| USER-03 | 5.4.3-01–04 pp.87–88: same prefilled form, Reps chips for SM, popup choices above field | [ ] Edit button; [ ] current assignments; [ ] do not copy non-SR choices apparently shown in figure; Q13 |
| USER-04 | 5.4.4-01–02 p.92: Confirm modal over Users; top-centered success notification | [ ] M24/M25; Yes/No/X |
| ROLE-01 | 6.1-01–02 pp.96–97: Store-only navigation; manager Add includes Users; manager Edit exactly four rows | [ ] No Settings and no Edit Users field; [ ] retain standard layout/controls and visibility filtering |
| ROLE-02 | pp.100–103: no separate figure; inherits standard Store/Visit composition | [ ] Store-only navigation, direct/unassigned data; [ ] no invented role-specific redesign |

## Visual acceptance workflow (proposal)

1. Agree original screen assets, baseline desktop viewport, font/logo source, browser and zoom (Q16). Archive approved references with figure-to-capture mapping; do not commit confidential screen data beyond repository policy.
2. Build shared shell/modal/grid primitives after Task 2 approval. Compare expanded/collapsed shell before CRUD.
3. Capture each normal/invalid/selected/menu/confirmation state above at the same viewport with deterministic test data. Overlay against approved screenshots; review crop scaling and interpolation before interpreting differences.
4. Record observed differences and stakeholder decisions, including explicit FRS text corrections. Sign off layout, labels, groups, states and messages independently of functional tests.
5. Define mobile/tablet behavior and browser/accessibility targets before responsive acceptance (Q16). Desktop fidelity does not supply missing mobile designs.

No browser application or visual regression test was run: this deliverable defines the future checklist.
