# Test Matrix

> Phase 1 requirements and architecture audit — 10 November 2026. Status: review required; no application code or migrations authorized. Source: original FRS v1.0 (14 October 2026), 103 pages, in `docs/reference/`, read in full including embedded screen figures. Page references below are PDF/printed pages (they agree). Figure IDs retain the FRS numbering, even where section numbers differ. **FRS fact** means specified behavior; **proposal** means architecture awaiting approval; **open** means unresolved. The user's React + TypeScript, Node + Fastify, new MySQL + Prisma, exact FRS UI, and solo developer decisions supersede older proposed-stack language. Authentication, deployment, and image storage remain open.

## Coverage and execution status

Inventory: **87 acceptance-criterion occurrences, 85 distinct source IDs**, counted from all 103 PDF pages and checked against this table. FRS repeats SL-AC-04 and VL-AC-05; occurrence descriptions distinguish them without renumbering source requirements. IDs prefixed T are local test references, not replacement FRS IDs. Expected results below paraphrase criteria; exact UI strings are in SCREEN_MATRIX M01–M26. All tests are **planned / not executed**: no application exists or was built in this phase.

API integration tests exercise real MySQL constraints/transactions when implementation is approved; E2E validates rendered behavior and complete flows; unit tests target pure validation/policy boundaries; visual review compares the FRS figure states. A test marked blocked by OPEN_QUESTIONS cannot be reported passed until its decision and implementation exist.

| FRS ID / occurrence | Local test | FRS pages | Screen | Test type | Expected behavior |
|---|---|---|---|---|---|
| LG-AC-01 | T-LG-01 | 10 | AUTH-01 | E2E + API integration | Required blur gives red border and M01 on hover |
| LG-AC-02 | T-LG-02 | 10 | AUTH-01 | E2E + API integration + validation unit | Login disabled when either mandatory field blank |
| LG-AC-03 | T-LG-03 | 10 | AUTH-01 | E2E + API integration | Correct Admin login opens Store – List |
| LG-AC-04 | T-LG-04 | 10 | AUTH-01 | E2E + API integration | Incorrect credentials grant no access; M02 |
| CS-AC-01 | T-CS-01 | 14–15 | SHELL-01/02 | E2E + visual | Role-appropriate brand/header/navigation appears |
| CS-AC-02 | T-CS-02 | 14–15 | SHELL-01/02 | E2E + visual | Collapse adjusts content and preserves page state |
| CS-AC-03 | T-CS-03 | 14–15 | SHELL-01/02 | E2E + visual | Demo Account and profile image have no action |
| CS-AC-04 | T-CS-04 | 14–15 | SHELL-01/02 | E2E + visual | Logout Yes ends session; No keeps session |
| SL-AC-01 | T-SL-01 | 19–20 | STORE-01 | E2E + visual | Admin landing page is Store – List |
| SL-AC-02 | T-SL-02 | 19–20 | STORE-01 | E2E + visual | No selection disables Edit/Store Visits/Delete |
| SL-AC-03 | T-SL-03 | 19–20 | STORE-01 | E2E + visual | Single selected store yellow and actions enabled |
| SL-AC-04 [search occurrence] | T-SL-04 | 19–20 | STORE-01 | E2E + visual | Search matches City/State/Address/Store Number |
| SL-AC-05 | T-SL-05 | 19–20 | STORE-01 | E2E + visual | Reset clears search and restores default list |
| AS-AC-01 | T-AS-01 | 28–29 | STORE-02 | E2E + API integration | Required blur red and M01 hover |
| AS-AC-02 | T-AS-02 | 28–29 | STORE-02 | E2E + API integration + validation unit | Nonnumeric Store Number gives M05 and Add disabled |
| AS-AC-03 | T-AS-03 | 28–29 | STORE-02 | E2E + API integration + validation unit | State Code requires exactly two alphabetic characters; M06 |
| AS-AC-04 | T-AS-04 | 28–29 | STORE-02 | E2E + API integration | All roles get SR-only multi-select Users |
| AS-AC-05 | T-AS-05 | 28–29 | STORE-02 | E2E + API integration | Duplicate Store Number rejected with number in M07 |
| AS-AC-06 | T-AS-06 | 28–29 | STORE-02 | E2E + API integration | Valid unique store created; list refreshed; M08 |
| ES-AC-01 | T-ES-01 | 33–34 | STORE-03 | E2E + API integration | Selected store values prefilled |
| ES-AC-02 | T-ES-02 | 33–34 | STORE-03 | E2E + API integration | Users choices SR-only with paging and refresh |
| ES-AC-03 | T-ES-03 | 33–34 | STORE-03 | E2E + API integration | Invalid mandatory data disables Edit and shows field message |
| ES-AC-04 | T-ES-04 | 33–34 | STORE-03 | E2E + API integration + validation unit | Only selected store updated and list refreshed |
| SV-AC-01 | T-SV-01 | 37 | STORE-04 | E2E + API integration | Store Visits shows only selected store visits |
| SV-AC-02 | T-SV-02 | 37 | STORE-04 | E2E + API integration | No visits displays M10 |
| DS-AC-01 | T-DS-01 | 40 | STORE-05 | E2E + API integration | Delete opens M11 confirmation |
| DS-AC-02 | T-DS-02 | 40 | STORE-05 | E2E + API integration | No/X leaves store unchanged |
| DS-AC-03 | T-DS-03 | 40 | STORE-05 | E2E + API integration | Yes deletes selected store only and refreshes |
| VL-AC-01 | T-VL-01 | 48 | VISIT-01 | E2E + visual | Normal and grouped columns plus horizontal scroll shown |
| VL-AC-02 | T-VL-02 | 48 | VISIT-01 | E2E + visual | Search matches City/State/Address |
| VL-AC-03 | T-VL-03 | 48 | VISIT-01 | E2E + visual | Selection enables Upload Images/Edit/Delete |
| VL-AC-04 | T-VL-04 | 48 | VISIT-01 | E2E + visual | View Images enabled iff selected visit has images |
| VL-AC-05 [Reset occurrence] | T-VL-05 | 48 | VISIT-01 | E2E + visual | Reset restores default visit list |
| AV-AC-01 | T-AV-01 | 56 | VISIT-02 | E2E + API integration + validation unit | Calendar allows dates through today only |
| AV-AC-02 | T-AV-02 | 56 | VISIT-02 | E2E + API integration + validation unit | Blank prices/install values save as zero |
| AV-AC-03 | T-AV-03 | 56 | VISIT-02 | E2E + API integration | Checkboxes display Yes/No in listing |
| AV-AC-04 | T-AV-04 | 56 | VISIT-02 | E2E + API integration | Both sample choices offer No/Yes/Broken |
| AV-AC-05 | T-AV-05 | 56 | VISIT-02 | E2E + API integration | Valid save creates visit, refreshes list and M14 |
| VI-AC-01 | T-VI-01 | 60–61 | VISIT-03/03D | E2E + API integration | Only selected visit images and store context shown |
| VI-AC-02 | T-VI-02 | 60–61 | VISIT-03/03D | E2E + API integration | Previous/Next shows adjacent image |
| VI-AC-03 | T-VI-03 | 60–61 | VISIT-03/03D | E2E + API integration | Confirmed delete affects displayed image only and M16 |
| VI-AC-04 | T-VI-04 | 60–61 | VISIT-03/03D | E2E + API integration | No preserves image |
| UI-AC-01 | T-UI-01 | 66 | VISIT-04 | E2E + API integration | No file keeps Upload disabled |
| UI-AC-02 | T-UI-02 | 66 | VISIT-04 | E2E + API integration | Unsupported extension rejected and accepted formats listed via M18 |
| UI-AC-03 | T-UI-03 | 66 | VISIT-04 | E2E + API integration | Supported upload linked to selected visit and M19 |
| UI-AC-04 | T-UI-04 | 66 | VISIT-04 | E2E + API integration | Cancel/X uploads nothing |
| EV-AC-01 | T-EV-01 | 71 | VISIT-05 | E2E + API integration | Selected visit prefilled |
| EV-AC-02 | T-EV-02 | 71 | VISIT-05 | E2E + API integration + validation unit | Future date unavailable |
| EV-AC-03 | T-EV-03 | 71 | VISIT-05 | E2E + API integration + validation unit | Blank optional numerics use zero |
| EV-AC-04 | T-EV-04 | 71 | VISIT-05 | E2E + API integration + validation unit | Only selected visit updated and list refreshed |
| DV-AC-01 | T-DV-01 | 74 | VISIT-06 | E2E + API integration | Confirmation says store visit, not store; M20 |
| DV-AC-02 | T-DV-02 | 74 | VISIT-06 | E2E + API integration | No/X leaves visit unchanged |
| DV-AC-03 | T-DV-03 | 74 | VISIT-06 | E2E + API integration | Yes deletes selected visit only and refreshes |
| UL-AC-01 | T-UL-01 | 78 | USER-01 | E2E + visual + validation unit | Grid shows User Id/User Name/User Level/Country |
| UL-AC-02 | T-UL-02 | 78 | USER-01 | E2E + visual | No selection keeps Edit/Delete disabled |
| UL-AC-03 | T-UL-03 | 78 | USER-01 | E2E + visual | Selected user highlighted, Edit/Delete enabled |
| UL-AC-04 | T-UL-04 | 78 | USER-01 | E2E + visual | Each hover arrow offers ascending/descending/Columns |
| AU-AC-01 | T-AU-01 | 85 | USER-02 | E2E + API integration + validation unit | Required User Id/User Level/Country blur validation |
| AU-AC-02 | T-AU-02 | 85 | USER-02 | E2E + API integration | Roles Admin/Sales Representative/Sales Manager available; label Q12 |
| AU-AC-03 | T-AU-03 | 85 | USER-02 | E2E + API integration + validation unit | Invalid country capitals/code rejected with M21 |
| AU-AC-04 | T-AU-04 | 85 | USER-02 | E2E + API integration | Duplicate User Id rejected with M22 |
| AU-AC-05 | T-AU-05 | 85 | USER-02 | E2E + API integration | Unique valid user saved, refreshed and M23 |
| AU-AC-06 | T-AU-06 | 85 | USER-02 | E2E + API integration | SM shows optional SR-only multi-select Reps and saves reporting relationships |
| EU-AC-01 | T-EU-01 | 90 | USER-03 | E2E + API integration | Selected user prefilled |
| EU-AC-02 | T-EU-02 | 90 | USER-03 | E2E + API integration | Same three role options; Q12 |
| EU-AC-03 | T-EU-03 | 90 | USER-03 | E2E + API integration + validation unit | Invalid country gives M21 and Edit disabled |
| EU-AC-04 | T-EU-04 | 90 | USER-03 | E2E + API integration + validation unit | Only selected user updated and refreshed |
| EU-AC-05 | T-EU-05 | 90 | USER-03 | E2E + API integration | SM shows optional SR-only multiple Reps |
| DU-AC-01 | T-DU-01 | 93–94 | USER-04 | E2E + API integration | Delete prompts M24 |
| DU-AC-02 | T-DU-02 | 93–94 | USER-04 | E2E + API integration | No/X preserves selected user |
| DU-AC-03 | T-DU-03 | 93–94 | USER-04 | E2E + API integration | Yes deletes only selected user, refreshes and M25 |
| SM-AC-01 | T-SM-01 | 99 | ROLE-01 | API authorization integration + E2E | Store List/Visit visible; Settings Users absent |
| SM-AC-02 | T-SM-02 | 99 | ROLE-01 | API authorization integration + E2E | Manager-created store visible |
| SM-AC-03 | T-SM-03 | 99 | ROLE-01 | API authorization integration + E2E | Reporting rep assigned store visible |
| SM-AC-04 | T-SM-04 | 99 | ROLE-01 | API authorization integration + E2E | Unassigned store visible |
| SM-AC-05 | T-SM-05 | 99 | ROLE-01 | API authorization integration + E2E | Add Users is SR-only and multiple |
| SM-AC-06 | T-SM-06 | 99 | ROLE-01 | API authorization integration + E2E | Edit Store Users field absent |
| SM-AC-07 | T-SM-07 | 99 | ROLE-01 | API authorization integration + E2E + validation unit | Add/Edit calendar prevents future date |
| SR-AC-01 | T-SR-01 | 103 | ROLE-02 | API authorization integration + E2E | Store List/Visit visible; Settings Users absent |
| SR-AC-02 | T-SR-02 | 103 | ROLE-02 | API authorization integration + E2E | Direct assignment visible |
| SR-AC-03 | T-SR-03 | 103 | ROLE-02 | API authorization integration + E2E | Store assigned exclusively to another rep hidden |
| SR-AC-04 | T-SR-04 | 103 | ROLE-02 | API authorization integration + E2E | Unassigned store visible |
| SR-AC-05 | T-SR-05 | 103 | ROLE-02 | API authorization integration + E2E | Every visit belongs to visible store |
| SR-AC-06 | T-SR-06 | 103 | ROLE-02 | API authorization integration + E2E + validation unit | Add/Edit calendar prevents future date |
| SR-AC-07 | T-SR-07 | 103 | ROLE-02 | API authorization integration + E2E | Add Users SR-only and multiple |
| SL-AC-04 [column-controls occurrence] | T-SL-04-COLUMNS | 20 | STORE-01 | E2E + visual | Every hover arrow offers Sort Ascending/Sort Descending/Columns |
| VL-AC-05 [group-hide occurrence] | T-VL-05-GROUP | 48 | VISIT-01 | E2E + visual | Unchecking major group hides group and every child |

## Supplemental requirement and architecture coverage

These local IDs cover global prose, omitted edge cases and proposed technical controls. They are not invented FRS acceptance IDs.

| Local ID | Source / question | Type | Expected behavior |
|---|---|---|---|
| G-01 | §3 pp.5–6 | E2E + visual | Required red blur/hover and disabled submit for every required form; Cancel/X saves nothing; successful save closes and refreshes |
| G-02 | §3 p.6; listing sections | E2E | All columns visible initially, sorting works, column hiding and restoration work; one selected row only |
| G-03 | pp.16–17,42,75 | E2E + contract | No store/visit/Users grid pagination; Users has no search; only Store Users dropdown pagination/refresh |
| G-04 | pp.26–29,31–34 | API integration + E2E | Assignment chips persist across pages; refresh returns first/default page; no Admin/SM choices |
| G-05 | pp.27–28,33,84,90 | DB/API integration | Concurrent duplicate creates/edits fail safely; unchanged own identifier is not a duplicate; M07/M22 |
| G-06 | pp.53–55,68–70; Q11 | Unit + API integration | All nine numeric fields default blank to zero, decimals round-trip exactly, reject nonnumeric/overflow per approved precision/sign/rounding |
| G-07 | pp.53–54,68–69 | API integration | Six exact stock codes once each; reject unknown/duplicate codes; separate stock/install Step Ahead; no checkbox/price coupling invented |
| G-08 | pp.55,70,98,103; Q09/Q17 | Unit + API + E2E | Yesterday/today accepted; tomorrow rejected by picker and server at approved timezone boundary; approved exact feedback |
| G-09 | pp.62–66; Q10 | API integration + E2E | Each gif/jpg/png/bmp/jpeg accepted; just below/exact/above approved 10 MB boundary tested; unsupported and forged MIME/content rejected |
| G-10 | pp.57–61; Q10 | E2E + API | First/last navigation bounds; deletion preserves other images; agreed final-image state and grid imageCount refresh |
| G-11 | pp.19,35–37,48; Q17 | E2E | Distinguish selected-store no visits M10 from no search match; reset remains store-scoped |
| G-12 | pp.83–90; Q07/Q12 | Unit + API + E2E | Role switch shows/hides Reps; valid uppercase country list; invalid/repeated/non-SR relationships rejected; approved cleanup and defaults |
| G-13 | pp.38–40,72–74,91–94; Q04/Q05 | API integration | Approved deletion dependency/retention rules; failed delete leaves all related records and visibility intact |
| SEC-01 | Role matrix; master security baseline | API authorization integration | Anonymous denied; SM/SR user CRUD denied through direct requests; picker exposes only authorized SR choices |
| SEC-02 | §§7–8 | API authorization integration | Invisible store/visit/image inaccessible by guessed ID in every read/write; search/sort/count never leaks hidden records |
| SEC-03 | §7.1 | API authorization integration | Manager cannot change assignment via forged payload; original assignments unchanged; client role/creator spoof rejected |
| SEC-04 | §§7–8; Q06/Q07 | API authorization integration | Unassigned/direct/reporting/creator combinations, multi-rep duplicates, unrelated manager exclusion and relationship changes reflected immediately |
| SEC-05 | §6.2.3; master upload baseline | API integration | ImageId from another visit rejected; file bytes remain protected; unsafe filenames not used as paths; aborted upload cleanup |
| SEC-06 | Auth decision Q03/Q15 | Integration | Approved provisioning/session/logout/revocation, secret redaction and CSRF/rate limits if applicable; no insecure bypass |
| DB-01 | Database proposal | MySQL integration | Clean migration + seed six products; unique/FK enforcement, atomic visit/assignment rollback, decimal precision, deletion actions match approval |
| VF-01 | DESIGN_FIDELITY_CHECKLIST | Visual review | Every figure state mapped to comparison capture; source-required corrected visit-delete wording retained; unresolved labels signed off |
| FLOW-01 | §§4–8 | E2E | Approved login → Admin user/report setup → store assignment → visit creation → upload/view/delete image → role visibility checks → logout; Q01–Q03 must be resolved |

## Traceability and acceptance gates

IMPLEMENTATION_PLAN contains section → screen → API → database → test mapping; SCREEN_MATRIX lists the source figures for visual cases. Each feature requires relevant acceptance and supplemental tests, typecheck/build/lint, visual review and owner sign-off. Security proposals are not reported as source ACs. No test passes are claimed by this documentation audit; only inventory completeness and internal references have been checked.
