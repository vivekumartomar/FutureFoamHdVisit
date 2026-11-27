# Screen Matrix

> Phase 1 requirements and architecture audit — 10 November 2026. Status: review required; no application code or migrations authorized. Source: original FRS v1.0 (14 October 2026), 103 pages, in `docs/reference/`, read in full including embedded screen figures. Page references below are PDF/printed pages (they agree). Figure IDs retain the FRS numbering, even where section numbers differ. **FRS fact** means specified behavior; **proposal** means architecture awaiting approval; **open** means unresolved. The user's React + TypeScript, Node + Fastify, new MySQL + Prisma, exact FRS UI, and solo developer decisions supersede older proposed-stack language. Authentication, deployment, and image storage remain open.

## Shared behavior and source precedence

FRS §§3–5, pp.5–15: blur of an empty required field gives a red boundary; hover displays `This field is required.` Submission stays disabled until required data is valid. Single selected row is yellow; record actions stay disabled without selection. Cancel/X discards changes; successful saves close the modal and refresh its grid. All listing columns start visible; hover arrow opens `Sort Ascending`, `Sort Descending`, `Columns`; hiding a group hides its children. Search runs on Search, not on typing. Loading/network-error behavior is unspecified (Q19). All listed lengths require confirmation under p.6; these are source values, not silently approved limits.

## Screen and modal inventory

Each row inherits shared behavior and the field/message registries below. AC ranges include both occurrences of duplicated IDs (see TEST_MATRIX).

| ID | FRS section; pages; figures | Fields/content and actions | States / acceptance criteria |
|---|---|---|---|
| AUTH-01 | §4.1; 7–10; 4.1-01–03 | `Sign into your account`; User ID, Password; Login | Empty, blurred invalid, filled, authentication failure, success → Store – List; LG-AC-01–04 |
| SHELL-01 | §5; 11–15; 5.1-01–02 | Future Foam brand, hamburger, Demo Account/profile, logout; Store > List/Visit, Settings > Users (Admin) | Expanded/collapsed preserves page; active navigation; profile inert; CS-AC-01–03 |
| SHELL-02 | §5; 13–15; 5.1-03 | Logout confirmation; Yes/No | Yes ends session, No preserves session; CS-AC-04 |
| STORE-01 | §6.1.1; 16–20; 5.2.1-01–02 | `Stores`; New, Edit, Store Visits, Delete; Search, Reset; Store Number, Address, City, State Code | No selection/selected, search/no match, sort/column menu; no pagination; SL-AC-01–05 plus duplicate 04 |
| STORE-02 | §6.1.2; 21–29; 5.2.2-01–09 | `Add Store`; store fields below; Add, Cancel/X; Users picker | Required/format invalid, duplicate, success; rep-only multi-select, paged choices and refresh → default page; AS-AC-01–06 |
| STORE-03 | §6.1.3; 30–34; 5.2.3-01–02 | `Edit Store`; same fields prefilled; Edit, Cancel/X | Update selected store only; Admin assignments editable; manager Users absent; ES-AC-01–04, SM-AC-06 |
| STORE-04 | §6.1.4; 35–37; 5.2.4-01 | `Store Visits`; visit grid scoped to selected store | Matching visits only; empty grid `No data available.`; SV-AC-01–02 |
| STORE-05 | §6.1.5; 38–40; 5.2.5-01 | `Confirm`; store-delete message; Yes/No/X | No/X unchanged; Yes selected record only + refresh; DS-AC-01–03 |
| VISIT-01 | §6.2.1; 41–48; 5.3.1-01–08 | `Store Visits`; New, View Images, Upload Images, Edit, Delete, Search, Reset; grid below | Horizontal scroll; selection; View Images requires images; no specified pagination; conflicting no-match feedback; VL-AC-01–05 plus duplicate 05 |
| VISIT-02 | §6.2.2; 49–56; 5.3.2-01–07 | `Add Visit`; visit fields below; Save, Cancel/X; calendar | Future dates unavailable; stock/numeric defaults; save refresh; store/rep binding open; AV-AC-01–05 |
| VISIT-03 | §6.2.3; 57–61; 5.3.3-01,03 | `Store Visits Images For Store# [Store Number]`; current image; Previous/Next, Delete, X | Only selected visit images; arrows visible only where movement available; last-image deletion behavior open; VI-AC-01–02 |
| VISIT-03D | §6.2.3; 58–61; 5.3.3-02 | Image-delete confirmation; Yes/No | Delete displayed image only; cancel retains; VI-AC-03–04 |
| VISIT-04 | §6.2.4; 62–66; 5.3.4-01–04 | `Upload Image`; one required file, file icon; Upload, Cancel/X | Filename displayed; no file/unsupported/valid/success; gif/jpg/png/bmp/jpeg, max 10 MB; UI-AC-01–04 |
| VISIT-05 | §6.2.5; 67–71; 5.3.5-01 | `Edit Visit`; visit fields prefilled; Save, Cancel/X | Store association preserved; selected visit only; same rules as Add; EV-AC-01–04 |
| VISIT-06 | §6.2.6; 72–74; 5.3.6-01 | `Confirm`; corrected visit-delete message; Yes/No/X | Screenshot is explicitly marked for correction; DV-AC-01–03 |
| USER-01 | §6.3.1; 75–78; 5.4.1-01–03 | `Users`; New, Edit, Delete; User Id, User Name, User Level, Country | Admin only; selected yellow row; sort/column menus; **no search or pagination**; UL-AC-01–04 |
| USER-02 | §6.3.2; 79–85; 5.4.2-01–07 | `Add User`; user fields below; Add, Cancel/X | Required/invalid country/duplicate/success; conditional Reps; no password creation; AU-AC-01–06 |
| USER-03 | §6.3.3; 86–90; 5.4.3-01–04 | `Edit User`; user fields prefilled; Edit, Cancel/X | Same validation, selected account only; conditional Reps prefilled; EU-AC-01–05 |
| USER-04 | §6.3.4; 91–94; 5.4.4-01–02 | `Confirm`; user-delete message; Yes/No/X | No/X unchanged, Yes selected account + refresh; DU-AC-01–03 |
| ROLE-01 | §7.1; 95–99; 6.1-01–02 | Manager variant of standard screens; Add Users present, Edit Users absent | Created/reporting/unassigned stores and their visits; SM-AC-01–07 |
| ROLE-02 | §8.1; 100–103; no new figures | Rep variant of standard screens; Add Users present | Direct/unassigned stores and their visits; SR-AC-01–07 |

## Field registry

Blank means the FRS explicitly specifies blank; unspecified means it supplies no limit/default. Display punctuation/labels in figures must be checked with the fidelity checklist; do not replace `User Id` in Users with login `User ID`.

| Screens | Exact field | Type; length | Required | Placeholder/default; validation |
|---|---|---|---|---|
| AUTH-01 | User ID | Text; 50 | Yes | `user id`; nonempty |
| AUTH-01 | Password | Password; 128 | Yes | `Password`; masked, nonempty; credential rules open |
| STORE-02/03 | Store Number | Numeric; 20 | Yes | Blank; numeric and unique, edit excludes current record; digit/zero semantics Q08 |
| STORE-02/03 | Address | Text; 255 | Yes | Blank |
| STORE-02/03 | City | Text; 100 | Yes | Blank |
| STORE-02/03 | State Code | Text; 2 | Yes | Blank; exactly two alphabetic characters, no numbers/special characters; uppercase not required by text |
| STORE-02/03 | Users | Multi-select; N/A | No | `Select Users`; only Sales Representatives; paging/refresh; manager edit absent |
| STORE-01 | Search | Text; unspecified | No | Figure: `Enter City / State / Address / Store Number`; button filters those four fields |
| VISIT-01 | Search | Text; unspecified | No | Figure: `Enter City / State / Address`; button filters those three fields |
| VISIT-02/05 | Visit Date | Date picker; N/A | Yes | `Current value / selected date`; ≤ today; timezone/default ambiguity Q09 |
| VISIT-02/05 | Contractor – In Stock? | Checkbox; N/A | No | Unchecked on Add; Yes/No grid |
| VISIT-02/05 | Contractor – Price | Numeric; 10,2 | No | 0 when blank |
| VISIT-02/05 | Contractor6 – In Stock? | Checkbox; N/A | No | Unchecked on Add; Yes/No grid |
| VISIT-02/05 | Contractor6 – Price | Numeric; 10,2 | No | 0 when blank |
| VISIT-02/05 | Contractor8 – In Stock? | Checkbox; N/A | No | Unchecked on Add; Yes/No grid |
| VISIT-02/05 | Contractor8 – Price | Numeric; 10,2 | No | 0 when blank |
| VISIT-02/05 | Step Ahead – In Stock? | Checkbox; N/A | No | Unchecked on Add; Yes/No grid |
| VISIT-02/05 | Step Ahead – Price | Numeric; 10,2 | No | 0 when blank |
| VISIT-02/05 | Area Rug Pad – In Stock? | Checkbox; N/A | No | Unchecked on Add; Yes/No grid |
| VISIT-02/05 | Area Rug Pad – Price | Numeric; 10,2 | No | 0 when blank |
| VISIT-02/05 | Bulk Foam – In Stock? | Checkbox; N/A | No | Unchecked on Add; Yes/No grid |
| VISIT-02/05 | Bulk Foam – Price | Numeric; 10,2 | No | 0 when blank |
| VISIT-02/05 | Life Proof | Numeric; 10,2 | No | 0 when blank; Install Products |
| VISIT-02/05 | Tempur | Numeric; 10,2 | No | 0 when blank; Install Products |
| VISIT-02/05 | Step Ahead | Numeric; 10,2 | No | 0 when blank; separate from stock Step Ahead |
| VISIT-02/05 | Deck Boards | Dropdown; N/A | No | `No`; options `No`, `Yes`, `Broken` |
| VISIT-02/05 | Swing Arm | Dropdown; N/A | No | `No`; options `No`, `Yes`, `Broken` |
| VISIT-02/05 | Comments | Text area; 500 | No | Blank |
| VISIT-04 | Upload Image | File selection; N/A | Yes | `Upload Image`; one supported image, max 10 MB; size message unspecified |
| USER-02/03 | User Id | Text; 50 | Yes | Blank; unique; editable per p.89 |
| USER-02/03 | User Name | Text; 100 | No | Blank |
| USER-02/03 | User Level | Dropdown; N/A | Yes | `Select User Level`; text says `Admin`, `Sales Representative`, `Sales Manager`; figure shows `Administrator` (Q12) |
| USER-02/03 | Country | Text; 2 | Yes | `Blank / existing country code`; valid code in capitals; code set/default open |
| USER-02/03 | Reps | Multi-select Dropdown; N/A | No | `Select Reps`; shown only for Sales Manager; only Sales Representatives; figure 5.4.3-04 appears inconsistent (Q13) |

## Visit grid hierarchy

FRS pp.42–46, figures 5.3.1-01–08: normal columns `Date`, `Sales Rep`, `Store#`, `City`, `State`; group `In-Store Stock Products`: Contractor, Contractor6, Contractor8, Step Ahead, Area Rug Pad, Bulk Foam, each numeric price and `In Stock?`; group `Install Products`: Life Proof, Tempur, Step Ahead; group `Conditions of samples`: Deck Boards, Swing Arm; `Comments`. The screenshots put the product name over its price column and pair it with In Stock?; the field table describes Price and In Stock? rather than supplying a nested Price header for each product. Preserve the figure hierarchy, do not invent extra header tiers. Form figures show `In-Store Stock Products`, `Install Products`, `Conditions of samples`, and the inner headings `Item`, `In Stock?`, `Price`.

## Exact message registry

Messages are transcribed from FRS tables, preserving case and punctuation; line wraps are removed. Only bracketed tokens are substituted. UI selection/disabled states with no message must not acquire new notifications.

| Key | Exact text | Source/use |
|---|---|---|
| M01 | This field is required. | pp.5,10 and all mandatory forms |
| M02 | Authentication: Login failed | p.10 login failure |
| M03 | Are you sure want to logout? | p.14 logout |
| M04 | No matching records found. | p.19 stores; p.48 visit no-result row |
| M05 | Please enter a valid number | pp.27,33 Store Number |
| M06 | The maximum length for this field is 2. Numbers and special characters are not allowed. | pp.27–28,33 State Code |
| M07 | Store already exists with number [Store Number]. | pp.28,33 duplicate |
| M08 | Store has been added successfully. | p.28 |
| M09 | Changes have been saved successfully. | pp.33,70,90 store/visit/user update |
| M10 | No data available. | pp.35–37 selected store has no visits |
| M11 | Are you sure you want to delete the store? | pp.39–40 |
| M12 | The record has been deleted successfully. | pp.40,74 store/visit deletion; failure text not supplied |
| M13 | Please enter a valid value. | pp.48,55,70 numeric/date; conflicting search row on p.48 |
| M14 | Store visit Added successfully. | pp.55–56 |
| M15 | Are you sure you want to delete this image? | p.60 |
| M16 | Image has been deleted successfully. | p.60 |
| M17 | Please select an image file. | p.65 no-file row; Upload disabled |
| M18 | Incorrect file type for following file(s) as mentioned below. Invalid attachment uploads - [file name]. Please upload file with correct extensions - gif/jpg/png/bmp/jpeg. | p.65 unsupported extension |
| M19 | Image added successfully. | p.65 |
| M20 | Are you sure you want to delete the store visit? | pp.72–74; explicit correction takes precedence over figure |
| M21 | Please enter valid Country Code in caps. | pp.84,89 |
| M22 | User ID already exists. | pp.84,90 |
| M23 | User has been added successfully. | p.84 |
| M24 | Are you sure you want to delete the user? | pp.92–93 |
| M25 | User has been deleted successfully. | pp.93–94 |
| M26 | Please select today or an earlier date. | pp.98,103 manager/rep future-date feedback; conflicts with M13 |

No exact messages are specified for upload-too-large, transport failures, forbidden access, length overflow (apart from State Code), or concurrency. Do not invent these as FRS requirements. See OPEN_QUESTIONS Q10/Q19.
