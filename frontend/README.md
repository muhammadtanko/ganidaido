# Gani da Ido — frontend

Public project accountability tracker for the e-CAPH PAF-GSE Kaduna Project. Vite + React + TypeScript.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # type-check + production build into dist/
npm run lint
```

With the default settings the app runs against an **in-browser mock backend**. Data starts from the sample records in `src/data/mock/` and is saved in your browser (localStorage + IndexedDB for uploads). Sign in with any demo account; the password is `demo`. To start over, go to **Administration → Demo data → Reset**.

The public tracker at `/public` needs no sign-in.

## Mock vs real backend

`src/services/index.ts` is the only place that chooses:

| `.env` | Backend |
|---|---|
| `VITE_USE_MOCK=true` (default) | `src/services/mock/` — enforces roles, validation, workflow and audit like a real server |
| `VITE_USE_MOCK=false` + `VITE_API_BASE_URL=…` | `src/services/http.ts` — REST calls |

Both implement the `Api` interface in `src/services/contract.ts`. The endpoints, error format and server-side rules are in [`../docs/API_CONTRACT.md`](../docs/API_CONTRACT.md). App code only imports `api` from `src/services`; nothing outside the mock backend reads `src/data/mock`.

## Where things live

```
src/
  services/        contract.ts (API interface) · http.ts · mock/ (in-browser backend) · session.ts
  auth/            permissions.ts — role → permission table + publication workflow transitions
  validation/      field rules + hard business rules, shared by forms and the mock backend
  store/           DataStore — client cache over the service layer
  context/         AuthContext — session, sign-in, can()
  config/          evidence upload limits
  components/
    ui/            FormField, Modal, Toast, ExportMenu, EvidenceUpload/List, WorkflowActions, Filters…
    records/       detail views + change history for updates, verifications, feedback, commitments
    layout/        Sidebar (role-aware nav), route guards
  views/           Dashboard, Projects, Updates, Verification, Feedback, Commitments, Review,
                   Safeguarding, AuditLog, Admin, MobileApp (field update app), Public, Auth
  utils/           export (CSV / Excel / PDF), image metadata stripping, formatting
```

## Business rules enforced

- Project IDs are generated from the sector (`GDI-EDU-004`) and never change.
- One monthly update per project per month. Resubmitting increments the version and keeps history in the audit log.
- A verification can't be "Verified" without evidence. A commitment can't be "Completed" without closure evidence.
- Safeguarding feedback goes to a restricted, Administrator-only register. It never appears in lists, exports, dashboards or the public site.
- Only Published records reach the public site. Editing an Approved or Published record sends it back to Review.
- When an update is approved, its figures are copied to the project register. An approved "Verified" verification marks that project's updates as verified.
- Every change is audited, with field-level diffs.
