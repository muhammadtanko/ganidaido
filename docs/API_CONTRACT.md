# API Contract — Gani da Ido backend

**For:** whoever builds `backend/`.
**Source of truth:** `frontend/src/services/contract.ts` (TypeScript interface) and `frontend/src/types/index.ts` (payload shapes).
**Reference implementation:** `frontend/src/services/mock/index.ts` — an in-browser backend that already enforces every rule below. When in doubt, match its behaviour.

To switch the frontend to the real backend, set in `frontend/.env`:

```
VITE_USE_MOCK=false
VITE_API_BASE_URL=https://api.example.org
```

---

## Conventions

| | |
|---|---|
| Format | JSON request and response bodies (except evidence upload: `multipart/form-data`) |
| Auth | `Authorization: Bearer <token>` on every endpoint except `/api/auth/login`, `/api/reference/lgas` and `/api/public/*` |
| Errors | `{ "message": string, "fieldErrors"?: { "<field>": "<message>" } }` |
| Status codes | `401` not signed in / session expired · `403` role not allowed · `404` not found · `409` conflict (duplicate, protected delete) · `422` validation failed (include `fieldErrors`) |
| Dates | `YYYY-MM-DD`; reporting month `YYYY-MM`; timestamps ISO 8601 UTC |
| Money | Whole naira as numbers (no strings, no kobo) |

The frontend shows `message` to the user and maps `fieldErrors` onto form fields, so write both in plain English.

---

## Endpoints

| Service method | Method & path | Permission | Notes |
|---|---|---|---|
| `auth.login(email, password)` | `POST /api/auth/login` | — | → `{ token, user }`. 401 for bad credentials or deactivated account |
| `auth.logout()` | `POST /api/auth/logout` | signed in | 204 |
| `auth.me()` | `GET /api/auth/me` | signed in | → `User`. Used on page load to restore the session |
| `users.list()` | `GET /api/users` | `manage:users` | |
| `users.create(input)` | `POST /api/users` | `manage:users` | `{ name, email, role }`. Send an invite to set a password. 422 on duplicate email |
| `users.update(id, patch)` | `PATCH /api/users/:id` | `manage:users` | `{ name?, role?, active? }`. 409 if it would leave no active Administrator, or if a user deactivates themself |
| `reference.lgas()` | `GET /api/reference/lgas` | public | → `string[]` |
| `reference.saveLgas(list)` | `PUT /api/reference/lgas` | `manage:reference` | 409 if removing an LGA a project still uses |
| `projects.list()` | `GET /api/projects` | `view:internal` | All publication statuses |
| `projects.get(id)` | `GET /api/projects/:id` | `view:internal` | |
| `projects.create(input)` | `POST /api/projects` | `create:project` | Server assigns `id` — see ID rules |
| `projects.update(id, patch)` | `PATCH /api/projects/:id` | `edit:project` | `id` immutable |
| `projects.remove(id)` | `DELETE /api/projects/:id` | `delete:project` | 409 unless Draft/Rejected **and** no linked records |
| `updates.list({ projectId? })` | `GET /api/updates?projectId=` | `view:internal` | |
| `updates.create(input)` | `POST /api/updates` | `create:update` | 422 if an update exists for the same project + month |
| `updates.update(id, patch)` | `PATCH /api/updates/:id` | `edit:update` | Resubmission: `projectId`/`reportingMonth` fixed, `version += 1`, `isVerified = false` |
| `verifications.list({ projectId? })` | `GET /api/verifications?projectId=` | `view:internal` | |
| `verifications.create(input)` | `POST /api/verifications` | `create:verification` | |
| `verifications.update(id, patch)` | `PATCH /api/verifications/:id` | `edit:verification` | |
| `feedback.list({ projectId? })` | `GET /api/feedback?projectId=` | `view:internal` | **Never returns safeguarding cases, for any role** |
| `feedback.listSafeguarding()` | `GET /api/safeguarding` | `view:safeguarding-admin` | Log every call in the audit trail |
| `feedback.create(input)` | `POST /api/feedback` | `create:feedback` | |
| `feedback.update(id, patch)` | `PATCH /api/feedback/:id` | `edit:feedback`; safeguarding cases need `view:safeguarding-admin` | |
| `referrals.listCases()` | `GET /api/referral-cases` | `manage:referrals` | Own cases only unless `view:all-referrals` |
| `referrals.createCase(input)` | `POST /api/referral-cases` | `manage:referrals` | `age` is optional whole years (string, blank = unknown) and must match `ageGroup` (under 18 = Child). Keep it out of reports and logs |
| `referrals.updateCase(id, patch)` | `PATCH /api/referral-cases/:id` | `manage:referrals` | 404 for another user's case unless `view:all-referrals` |
| `referrals.list(caseId)` | `GET /api/referrals?caseId=` | `manage:referrals` | Same ownership rule as the case |
| `referrals.create(input)` | `POST /api/referrals` | `manage:referrals` | `pathways` is a non-empty array of service pathways |
| `referrals.update(id, patch)` | `PATCH /api/referrals/:id` | `manage:referrals` | `caseId` fixed |
| `referrals.listMilestones(caseId)` | `GET /api/court-milestones?caseId=` | `manage:referrals` | Same ownership rule as the case |
| `referrals.createMilestone(input)` | `POST /api/court-milestones` | `manage:referrals` | 409 unless the case has a `Legal aid` or `Police` referral |
| `referrals.updateMilestone(id, patch)` | `PATCH /api/court-milestones/:id` | `manage:referrals` | `caseId` fixed |
| `referrals.listClosureReviews(caseId)` | `GET /api/closure-reviews?caseId=` | `manage:referrals` | Same ownership rule as the case |
| `referrals.createClosureReview(input)` | `POST /api/closure-reviews` | `manage:referrals`; `Approved to close` needs `approve:closures` | 409 if a `Pending` review exists |
| `referrals.updateClosureReview(id, patch)` | `PATCH /api/closure-reviews/:id` | as above | 409 unless the review is still `Pending` |
| `referrals.report(period)` | `GET /api/referral-report?period=` | `view:referral-reports` | `{ period, sections }`; `period` is `all`, `YYYY` or `YYYY-Qn`. Log each call |
| `commitments.list({ projectId? })` | `GET /api/commitments?projectId=` | `view:internal` | |
| `commitments.create(input)` | `POST /api/commitments` | `create:commitment` | |
| `commitments.update(id, patch)` | `PATCH /api/commitments/:id` | `edit:commitment` | `version += 1` on every save |
| `workflow.setStatus(entity, id, status, note?)` | `POST /api/workflow/:entity/:id` | see workflow | Body `{ status, note? }`; `entity` ∈ `project, update, verification, feedback, commitment` |
| `evidence.upload(file, meta)` | `POST /api/evidence` | `view:internal` | multipart: `file`, `metadataStripped`. → `EvidenceFile` |
| `evidence.url(id)` | `GET /api/evidence/:id/url` | `view:internal` | → `{ url }` (short-lived signed URL) |
| `audit.list(query)` | `GET /api/audit?entity=&entityId=&user=&limit=` | `view:audit` | Newest first |
| `public.projects()` | `GET /api/public/projects` | public | `PublicProject[]`, Published only |
| `public.project(id)` | `GET /api/public/projects/:id` | public | `PublicProjectDetail`; 404 unless Published |
| `public.lgaSummary()` | `GET /api/public/lga-summary` | public | `LgaStats[]` for all 23 LGAs, computed from Published records only (no safeguarding; feedback needs a public response). Formula in `frontend/src/utils/lgaStats.ts` |
| `public.sendFeedback(input)` | `POST /api/public/feedback` | public | multipart: `name, phone, email, lga, projectId, otherProject, message`, up to 3 `photos` (JPG/PNG/WebP, 5 MB each); needs a phone or email. `projectId` is a Published project in that LGA, or `other` with `otherProject`. Store photos privately, check their type, scan them and re-strip metadata. Rate-limit and spam-protect it. Keep contact details out of logs |
| `messages.list()` | `GET /api/messages` | `edit:feedback` | `PublicMessage[]`, newest first. Never published |
| `messages.markHandled(id)` | `POST /api/messages/:id/handled` | `edit:feedback` | |
| `messages.photoUrl(photoId)` | `GET /api/messages/photos/:photoId/url` | `edit:feedback` | → `{ url }`, short-lived |

The role → permission table is `frontend/src/auth/permissions.ts`. Enforce it on the server; the frontend only uses it to hide buttons.

---

## Server-side rules (must enforce — PRD §8)

**Fields the client never sets.** Ignore these in any create/patch body: `id`, `createdBy`, `createdAt`, `updatedBy`, `updatedAt`, `publicationStatus`, `isVerified`, `isSafeguarding`, `version`, `submittedAt`, `dateClosed`.

**IDs.**
- Project: `GDI-{EDU|HLT|ENV|SP}-{NNN}` from the sector, next free number, never reused and never changed.
- Update: `UPD-{project suffix}-{YYYY-MM}`, e.g. `UPD-EDU-001-2024-10`.
- Verification: `VER-{project suffix}-{NNN}`. Feedback: `FB-{YYYY}-{NNN}`. Commitment: `CMT-{YYYY}-{NNN}`.

**Validation.** Run the same rules as `frontend/src/validation/index.ts` and return 422 + `fieldErrors`. That includes:
- Project name 5–150 characters, LGA from the approved list, funder required, end date ≥ start date, money ≥ 0, progress 0–100.
- **One update per project per month.**
- **No `Verified` result without an evidence reference or file.**
- **No commitment `Completed` without closure evidence (a reference or a file).**
- Feedback: `Referred` needs `assignedTo`; `Closed` needs `actionTaken`.

**Safeguarding.**
- `category = "Safeguarding Concern"` → set `isSafeguarding = true` and clear `publicResponse`. The flag can never be unset, and the category can't be changed away.
- Exclude these cases from `/api/feedback`, every public endpoint and every aggregate.
- Workflow calls on them → 403.

**GBV referral cases** (from the Referral and GBV Case Tracker workbook).
- **Do not accept live data until** there is real authentication, encryption at rest and access logging.
- IDs are random: `GBV-XXXXXX` (case), `REF-XXXXXX` (referral). Also never client-set: `createdById`.
- Store no names, contacts, addresses, narratives or medical details. Officer, owner and service-point fields are codes: `^[A-Za-z0-9-]{2,20}$`.
- A referral can't be `Sent`, `Received`, `Service accessed` or `Redirected` unless permission to share is `Recorded` or `Protocol exception`.
- `Received` and `Service accessed` need `receiptConfirmedDate`; `Service accessed` also needs `serviceOutcomeDate`.
- Never in public endpoints, aggregates, exports or the other modules. Audit entries record the action and ID only, never field values.
- Court milestones: IDs `CRT-XXXXXX`, no court reference numbers or documents; `outcome` and `nextAction` max 120 characters.
- Closure reviews: IDs `CLS-XXXXXX`. The decision sets the case status: `Pending` → `Closure review`, `Approved to close` → `Closed`, `Reopened` → `Reopened`, `Keep open` leaves it (or returns it to `In follow-up`). Clients cannot set `Closed`/`Reopened` directly.
- `Approved to close` needs: safety reviewed; survivor views and re-entry route not `Pending`; referral disposition and handover not `Pending`; closure reason, supervisor code and decision date. An open court matter needs handover `Agreed`.
- Report: compute and suppress on the server; never send case rows. A section with fewer than 5 items hides its total and every cell. Otherwise hide non-zero cells under 5, then more cells until at least two, summing to 5 or more, are hidden. `null` means hidden.
- A closed case rejects changes to the case and its referrals (409). Court milestones can still be updated.
- A decision other than `Pending` is permanent; reopening adds a new record.

**Edits to approved/published records.** A `PATCH` to a record that is `Approved` or `Published` sets it back to `Review` and logs a note. Changes to public data always get re-approved.

**Workflow.**
- Allowed transitions: Draft → Review; Review → Approved / Rejected; Approved → Published / Rejected; Rejected → Draft; Published → Review (unpublish).
- Each transition needs the matching permission (`TRANSITIONS` in `permissions.ts`).
- Rejected and unpublish require a `note`.
- A record can't be Published until its project is Published.
- Feedback can't be Approved or Published without a `publicResponse`.

**Cascades on approval.**
- Update → Approved/Published, when it is the latest approved month for its project: copy `progressPercent`, `currentStatus`, `amountReleasedToDate` and `amountSpentToDate` onto the project.
- Verification with result `Verified` → Approved/Published: set `isVerified = true` on that project's updates up to the verification month.
- Log both in the audit trail as `System`.

**Audit log.** Append-only. Log every sign-in/out, create, update (with a field-level `changes` diff), delete, workflow transition (with note), evidence upload and safeguarding register view. Never expose it outside `view:audit`.

**Evidence.**
- Allowed types: JPG, PNG, WebP, PDF, MP4. Max 10 MB (`frontend/src/config/evidence.ts`).
- The browser already re-encodes photos to strip EXIF/GPS and sends `metadataStripped=true`. The server should still strip metadata itself, because PDFs and videos arrive unstripped.
- Serve files through short-lived signed URLs, never public buckets.

**Public projections.** Build them exactly as `toPublicProject` and `public.project` in the mock do:
- Drop `createdBy`, verifier names, evidence, officer names, community and source group.
- A feedback summary appears only when `consentToUseAnonymously` is true.
