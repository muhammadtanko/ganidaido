# MVP Gap Analysis — Built vs. Developer TOR

**Status:** v2.0 — 23 Nov 2026 (replaces v1.0, which described the earlier read-only prototype in `app/`)
**Compares:** `frontend/` (Vite + React + TypeScript) against the Developer TOR workbook (`docs/Copy of e-CAPH Gani da Ido Accountability Tracker Prototypeand Developer TOR (1).xlsx`) and `docs/PRD.md` §10 MVP scope.

**Bottom line:** All 14 PRD MVP features are built and working in the frontend. They run against a **mock backend inside the service layer**, which enforces roles, validation, the workflow and the audit log the way the real server must. The app is complete as a working, demonstrable MVP. It is **not yet production-ready**, because there is no real backend. Data lives in each user's browser, sign-in is demo-only, and nothing is shared between users or devices. The backend is now the single largest gap, and its contract is written (`docs/API_CONTRACT.md`).

**Status key used below:**
- 🟢 **Done** — works end to end in the frontend; a real backend only has to persist it.
- 🟡 **Frontend done, needs backend** — the UI and rules exist, but the guarantee only holds once the server enforces it.
- 🔴 **Not done.**
- ⏸ **Deferred** to Phase 2 per PRD §10.

---

## 1. What currently exists (verified from code)

| Area | Current state |
|---|---|
| Stack | Vite + React 19 + TypeScript, React Router. Export libraries (`write-excel-file`, `jspdf`) load only when someone exports |
| Service layer | `src/services/contract.ts` defines one `Api` interface. `services/mock/` (in-browser backend) and `services/http.ts` (REST client) both implement it. `VITE_USE_MOCK=false` + `VITE_API_BASE_URL` switches the app to the real API with no view changes. Mock data is tree-shaken out of real-API builds |
| Data persistence | Mock backend: records in localStorage, uploaded files in IndexedDB. Survives reload, but **only in that browser** |
| Authentication | Email + password sign-in, session token restored on reload, sign-out. Mock accepts the demo accounts with password `demo`; deactivated users are refused |
| Roles / RBAC | One permission table (`src/auth/permissions.ts`) used by the UI (hides controls, guards routes) **and** by the mock backend (rejects calls with 403) |
| Write paths | Create/edit for projects, monthly updates, verifications, feedback and commitments. Project delete is restricted to Draft/Rejected projects with no linked records |
| Validation | `src/validation/` implements the Data Specification rules, shared by forms (live errors and warnings) and the mock backend (422 with field errors) |
| Publication workflow | Draft → Review → Approved → Published, plus Rejected and Unpublish, on all five record types. Review Queue page. Rejecting or unpublishing requires a reason |
| Evidence | Upload (type/size checked) with automatic EXIF/GPS stripping for photos, attached to updates, verifications, feedback and commitments. Files open from the record detail |
| Export | Excel, PDF and CSV on every list, the audit log and the public summary |
| Audit log | Every sign-in, change (with field-level before/after), workflow decision, upload and safeguarding-register view. Per-record history. Admin only |
| Public site | `/public`, no sign-in. Published, sanitised data only, served from separate public endpoints. Includes project detail pages |
| Design system | Faithful to `DESIGN_SYSTEM.md`; light/dark; responsive down to phone width |
| Offline | Mobile field app keeps an in-progress draft on the phone. No offline sync |
| Localization | English only; strings are hardcoded (no translation layer) |

---

## 2. Gap vs. Developer TOR (§4–§14)

| TOR requirement | Status | Notes |
|---|---|---|
| §4 Project register module | 🟢 Done | Create/edit/delete, auto ID, search and filters, detail page with all linked records |
| §4 Monthly progress reporting module | 🟢 Done | Desktop form plus mobile field app, both persisting. One per project/month, versioned resubmission, cumulative figures prefilled |
| §4 Field verification module | 🟢 Done | Create/edit with evidence enforcement; shows claimed vs. observed progress |
| §4 Community feedback & referral module | 🟢 Done | Intake, assignment, referral and closure; consent capture (default No); safeguarding routed to a restricted register |
| §4 Stakeholder commitment tracking | 🟢 Done | Create, follow-up (versioned), overdue detection, closure-evidence enforcement |
| §4 Simple dashboards | 🟢 Done | Internal (filters, by status/sector/type/LGA, needs-attention panel) and public |
| §4 Downloadable Excel/PDF reports | 🟢 Done | Excel, PDF and CSV for authorised roles; public summary download for everyone |
| §4 Document/photo reference | 🟡 Needs backend | Works now; files sit in browser storage until a server stores them |
| §4 Filters by sector/type/LGA/status/period | 🟢 Done | Period (from/to month) filter on updates, verifications, feedback and commitments |
| §5 User roles (Admin / Data Entry / Verifier / Approver / Public) | 🟡 Needs backend | All roles enforced in UI and mock; the server must enforce the same table |
| §6 Unique project ID | 🟢 Done | Generated from sector (`GDI-HLT-004`), immutable |
| §6 Distinct estimated / released / spent | 🟢 Done | Separate fields; warnings when spent > released or released > cost |
| §6 No "Verified" without evidence + record | 🟢 Done | Blocked in the form and by the service |
| §6 No commitment "Completed" without closure evidence | 🟢 Done | Blocked in the form and by the service |
| §6 Safeguarding never public | 🟡 Needs backend | Excluded from every list, export, aggregate and public endpoint in the mock; must be enforced server-side |
| §9 Reporting/dashboard requirements | 🟢 Done | |
| §10 Data protection: RBAC, activity logs, backups, consent controls | 🟡 Partial | RBAC, audit log and consent capture done. Backups and a password policy are backend work |
| §11 Accessibility / mobile-first / plain English | 🟢 Done | Labelled fields, keyboard-usable dialogs, large touch targets, no horizontal scroll at 390px |
| §11 Offline / save-and-sync | ⏸ Deferred | Draft autosave in the mobile app only |
| §11 Hausa-language readiness | 🔴 Not done | No translation layer yet (see §4) |

---

## 3. Gap vs. PRD §10 MVP table (14 must-haves)

| # | PRD MVP feature | Status | Notes |
|---|---|---|---|
| 1 | Project Register (full CRUD, unique ID, dropdowns) | 🟢 Done | |
| 2 | Monthly Progress Reporting | 🟢 Done | Approval copies figures to the project register |
| 3 | Field Verification with evidence enforcement | 🟢 Done | An approved "Verified" result marks that project's updates as verified |
| 4 | Community Feedback with safeguarding restriction & consent | 🟢 Done | Safeguarding category is sticky and can never be published |
| 5 | Commitment Tracker with closure-evidence enforcement | 🟢 Done | |
| 6 | Role-based access control | 🟡 Needs backend | |
| 7 | Publication workflow | 🟢 Done | Editing an Approved/Published record returns it to Review |
| 8 | Internal dashboard | 🟢 Done | |
| 9 | Public dashboard | 🟢 Done | Plus public project detail pages |
| 10 | Filters (sector/type/LGA/status/period) | 🟢 Done | |
| 11 | Evidence/document upload | 🟡 Needs backend | File storage |
| 12 | Excel/PDF export | 🟢 Done | |
| 13 | Audit log (Created/Updated By) | 🟡 Needs backend | Must be append-only on the server |
| 14 | Mobile-responsive UI, plain-English forms | 🟢 Done | |

**Score:**
- Frontend: 14 of 14 built and working.
- Production: 10 of 14 complete once data is persisted. The other 4 (RBAC, safeguarding enforcement, file storage, audit log) also depend on the server enforcing the same rules.

---

## 4. What is still left

### Blocking for production
1. **Backend API + database** (`backend/` is empty). Build to `docs/API_CONTRACT.md`. The mock backend (`frontend/src/services/mock/index.ts`) is a working reference for every rule.
2. **Real authentication:** password hashing and policy, invitation/reset emails, session expiry. The frontend already sends a Bearer token and returns to sign-in on a 401.
3. **Server-side enforcement** of RBAC, validation, the safeguarding exclusion, the workflow rules and the cascades. Today the browser enforces these, which is fine for a demo but not trustworthy in production.
4. **File storage** with signed URLs and server-side metadata stripping. The browser cleans photos; PDFs and videos arrive uncleaned and are flagged in the UI.
5. **Backups and hosting** (TOR §10, PRD §13 open question).

### Still open on the frontend
6. **Translatable string layer for Hausa readiness.** PRD §9 asks that the architecture avoid hardcoded English even though Hausa copy isn't required for MVP. Strings are currently inline.
7. **User guide and admin guide** (PRD §12 acceptance criteria). The developer docs exist (`frontend/README.md`, `docs/API_CONTRACT.md`); end-user docs do not.
8. **Automated tests.** The flows were verified with a one-off browser script; there is no test suite in the repo.

### Explicitly Phase 2 (PRD §10)
- Hausa UI copy
- True offline-first sync with conflict resolution
- Fully automated media-metadata pipeline
- Advanced analytics and trend charts
- External government system integrations

---

## 5. Decisions to confirm with e-CAPH

These were made during the build and can be changed:

| Decision | Current behaviour | Alternative |
|---|---|---|
| Editing published data | Any edit to an Approved/Published record sends it back to Review, so a published project leaves the public site until re-approved | Keep the last published version visible while a new revision is reviewed |
| Audit log access | Administrators only | Also give Approvers (M&E) read access |
| Feedback on the public site | Category, status and public response only; the summary only with consent; never community or source | Show only aggregated counts |
| Project figures | Copied from the latest *approved* monthly update | Copy on submission, or only after verification |
| Separation of duties | The same person can create and approve a record (e.g. an Administrator) | Block approving your own records |

---

## 6. Recommended next steps

1. Confirm the §5 decisions with e-CAPH, since they affect the backend rules.
2. Build the backend to `docs/API_CONTRACT.md`, then switch the frontend with `VITE_USE_MOCK=false`.
3. Run UAT with e-CAPH and LGA users on the hosted build (PRD §11 stage 4).
4. Add the translation layer and write the user and admin guides before pilot launch.

---
*Source comparison: `frontend/src/**`, `docs/PRD.md` §8–§12, and the Developer TOR workbook (Developer TOR, Data Specification and Lists sheets).*
