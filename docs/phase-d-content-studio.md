# Phase D — Content Studio: Data Model & UI Plan

Status: design only. No Firestore/Storage deploy, no schema changes committed beyond this document.

Goal: turn the mockup `frontend/code (4).html` ("Academic Content & Operations Studio") into a real, semester-scoped admin feature backed by Firestore + Firebase Storage, and make the student dashboard read from it.

---

## 1. Scope

In scope:

- Semester selector (`ALL`, `S1`..`S8`) filtering every studio tab and every student-facing query.
- Study Materials: real file upload to Firebase Storage, metadata in Firestore, search/filter, delete.
- Announcements: compose + live preview, publish now or schedule, scope by semester/department/batch.
- Timetable: editable weekly grid (6 periods x MON-FRI), upsert/delete slots, export.
- Marks & Internal Assessments: per-subject roster editor, batch commit, constraint validation.
- Attendance tracking: per-subject held/attended, compliance flags, audit log view.
- Admin-only audit trail for every mutation.

Out of scope for Phase D (later phases):

- Server-side enforcement migration (Phase 1 security) — Phase D ships UI + rules drafts, not deployed rules.
- PDF generation (Export Master PDF can initially print via browser CSS / export CSV).
- Cloud Functions for scheduled publishing, virus scanning, and email delivery.
- Faculty role workflows.

---

## 2. Current state (as of `078a51b`)

| Item | State |
| --- | --- |
| Collections | `users`, `materials`, `profileRequests`, `timetable` (all unscoped) |
| Storage | Not used anywhere; `studyMaterial.downloadUrl` is a text URL |
| `StudyMaterial.semester` | Exists (`number`) but ignored by queries |
| `TimetableSlot` | No semester/department/section/batch |
| `ExamNotice` | Type exists, no collection/service |
| Marks, attendance, fees | Client-side demo data in `server/initialData.ts`, no per-student collections |
| Audit/email logs | In-memory Express (`server.ts`), not persisted |
| Admin nav | `AdminPortalView.tsx` owns 5 tabs; no Content Studio route |

---

## 3. Data model

### 3.1 Conventions

- Every content document carries: `semester: number | 'ALL'` (1..8 or `'ALL'`), `deptCode: DeptCode | 'ALL'`, `batch: 'ALPHA' | 'BETA' | 'ALL'`, `updatedAt: ISO string`, `updatedBy: uid`.
- `DeptCode = 'CSE' | 'AIDS' | 'ECE' | 'EEE' | 'ME' | 'CE'` (matches LoginPage option labels). Keep `department` full-name string for display only.
- Deterministic IDs for upserts so re-saves are idempotent:
  - `timetable/{s}-{dept}-{batch}-{DAY}-{periodIndex}`
  - `marks/{s}-{dept}-{studentUid}-{courseCode}-{series}`
  - `attendance/{s}-{dept}-{studentUid}-{courseCode}`
  - `fees/{studentUid}-{s}`
  - Random IDs (`crypto.randomUUID()`) for `materials`, `announcements`, `auditLogs`.
- Semester filter helper in app: `scopeMatches(doc, user) => doc.semester === 'ALL' || doc.semester === user.semester`.

### 3.2 Collections

```ts
// users/{uid} — extend existing User
{
  ...User,
  deptCode: DeptCode,
  semester: number,          // required for students; drives all scoping
  batch?: 'ALPHA' | 'BETA',
  rollNo?: number
}

// materials/{id}
{
  id, title, description,
  courseCode, courseName,
  category: 'Lecture Notes' | 'Question Papers' | 'Lab Manuals' | 'Syllabus'
          | 'Internal Series Marksheet' | 'Attendance Registry Log',
  semester, deptCode, batch,
  fileName, fileSize: number, mimeType, storagePath, fileUrl,
  sha256?: string,
  uploadedBy: uid, uploadedByName, uploadedAt,
  downloadCount
}

// announcements/{id}
{
  id, title, body,
  type: 'EXAM_DIRECTIVE' | 'FEE_NOTICE' | 'GENERAL' | 'HOLIDAY' | 'PLACEMENT',
  priority: 'HIGH' | 'NORMAL',
  semester, deptCode, batch,
  pinned: boolean,
  status: 'DRAFT' | 'SCHEDULED' | 'PUBLISHED',
  publishAt, expiresAt?: string,
  authorUid, authorName, createdAt, updatedAt
}

// timetable/{id} — extend TimetableSlot
{
  id, day: 'MON'..'FRI', periodIndex: 1..6,
  startTime, endTime, time,
  subjectCode, subjectName, facultyName, room,
  isLab: boolean,
  semester, deptCode, batch, section
}

// examNotices/{id}
{
  id, title, series, semester, deptCode,
  startDate, endDate,
  schedule: [{ date, startTime, endTime, subjectCode, subjectName, venue }],
  hallTicketUrl?: string,
  published: boolean,
  authorUid, createdAt, updatedAt
}

// marks/{id}
{
  id, studentUid, studentId, studentName, rollNo,
  semester, deptCode, batch,
  courseCode, courseName, series: 'S1' | 'S2' | 'ASSIGNMENT',
  marks, maxMarks,          // maxMarks 50 for series, 100 for final
  updatedBy, updatedAt
}

// attendance/{id}
{
  id, studentUid, studentId, studentName,
  semester, deptCode, courseCode, courseName,
  held, attended, percentage,   // percentage derived on write
  updatedBy, updatedAt
}

// fees/{id}
{
  id, studentUid, studentId, studentName,
  semester, total, paid, dueDate,
  status: 'PAID' | 'PARTIAL' | 'PENDING',
  transactions: [{ txnId, amount, paidAt, mode }],
  updatedBy, updatedAt
}

// auditLogs/{id}
{
  id, actorUid, actorName, action: 'CREATE' | 'UPDATE' | 'DELETE' | 'PUBLISH' | 'UPLOAD',
  targetCollection, targetId, summary,
  before?: object, after?: object,
  ip?: string, userAgent?: string, createdAt,
  source: 'client' | 'server'
}

// emailLogs/{id} — move from in-memory server to Firestore (Phase 1 keeps API, writes here)
{
  id, recipientEmail, recipientName, subject, type,
  status: 'DELIVERED' | 'DISPATCHED_SANDBOX' | 'FAILED',
  previewHtml?, error?, sentAt
}
```

### 3.3 Indexes

Required composite indexes (firestore.indexes.json when we deploy):

- `announcements`: `semester ASC, status ASC, publishAt DESC`
- `materials`: `semester ASC, deptCode ASC, category ASC, uploadedAt DESC`
- `timetable`: `semester ASC, deptCode ASC, batch ASC, day ASC`
- `marks`, `attendance`: `semester ASC, deptCode ASC, courseCode ASC`
- `fees`: `semester ASC, status ASC`
- `auditLogs`: `targetCollection ASC, createdAt DESC`

### 3.4 Migration of existing data

1. `materials` and `timetable` docs without `semester` → backfill `semester: 'ALL'`, `deptCode: 'ALL'`, `batch: 'ALL'` (script using Admin SDK, Phase 1).
2. `initialData.ts` seeds stay as fallback only when the collection is empty, and now seed with `semester: 'ALL'`.
3. Once real semester-scoped docs exist, remove seed fallbacks from `firestoreService` listeners to avoid mixing demo data with live data.

---

## 4. Access control

### 4.1 Roles

- Admin = Firebase custom claim `role: 'admin'` (set via Admin SDK script; never client-side).
- Student = authenticated user with `users/{uid}` doc, `semester` set.
- Phase D assumes Phase 1 lands custom claims; until then, keep the current app-level admin check as a temporary gate and mark it `TODO(security)`.

### 4.2 Firestore rules (draft)

```js
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() { return request.auth != null; }
    function isAdmin()  { return signedIn() && request.auth.token.role == 'admin'; }
    function me()       { return request.auth.uid; }
    function mySem()    { return get(/databases/$(database)/documents/users/$(me())).data.semester; }
    function myDept()   { return get(/databases/$(database)/documents/users/$(me())).data.deptCode; }
    function scoped(d)  { return d.semester == 'ALL' || (signedIn() && d.semester == mySem()); }

    match /users/{uid} {
      allow read: if isAdmin() || me() == uid;
      allow create: if me() == uid
        && request.resource.data.role == 'STUDENT'
        && request.resource.data.status == 'PENDING';
      allow update: if isAdmin()
        || (me() == uid && request.resource.data.diff(resource.data).affectedKeys()
              .hasOnly(['phone','address','avatarUrl','updatedAt']));
      allow delete: if isAdmin();
    }

    match /materials/{id} {
      allow read: if signedIn() && scoped(resource.data);
      allow write: if isAdmin();
    }
    match /announcements/{id} {
      allow read: if signedIn() && scoped(resource.data)
        && (resource.data.status == 'PUBLISHED' || isAdmin());
      allow write: if isAdmin();
    }
    match /timetable/{id} {
      allow read: if signedIn() && scoped(resource.data);
      allow write: if isAdmin();
    }
    match /examNotices/{id} {
      allow read: if signedIn() && scoped(resource.data) && (resource.data.published || isAdmin());
      allow write: if isAdmin();
    }
    match /marks/{id} {
      allow read: if isAdmin() || (signedIn() && resource.data.studentUid == me());
      allow write: if isAdmin();
    }
    match /attendance/{id} {
      allow read: if isAdmin() || (signedIn() && resource.data.studentUid == me());
      allow write: if isAdmin();
    }
    match /fees/{id} {
      allow read: if isAdmin() || (signedIn() && resource.data.studentUid == me());
      allow write: if isAdmin();
    }
    match /profileRequests/{id} {
      allow read: if isAdmin() || (signedIn() && resource.data.studentDbId == me());
      allow create: if signedIn();
      allow update, delete: if isAdmin();
    }
    match /auditLogs/{id} {
      allow read: if isAdmin();
      allow create: if isAdmin();
      allow update, delete: if false;
    }
    match /emailLogs/{id} {
      allow read: if isAdmin();
      allow write: if isAdmin(); // server writes via Admin SDK bypass rules
    }
  }
}
```

Caveat: `get(users/...)` inside rules costs 1 read per document evaluation; acceptable at this scale. If it becomes hot, mirror `semester`/`deptCode` into custom claims (`role`, `sem`, `dept`) in Phase 1.

### 4.3 Storage rules (draft)

Path: `content/{scope}/{deptCode}/{courseCode}/{filename}` where `scope` is `all` or `s1`..`s8`.

```js
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /content/{scope}/{dept}/{course}/{file} {
      allow read: if request.auth != null;
      allow create, update: if request.auth.token.role == 'admin'
        && request.resource.size < 45 * 1024 * 1024
        && (request.resource.contentType == 'application/pdf'
            || request.resource.contentType == 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
            || request.resource.contentType == 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
            || request.resource.contentType == 'application/zip'
            || request.resource.contentType.matches('image/.*'));
      allow delete: if request.auth.token.role == 'admin';
    }
  }
}
```

Notes:

- Storage rules cannot filter reads by Firestore semester cheaply. Reads are authenticated-only; strict semester isolation is enforced by Firestore metadata + app queries, plus unguessable file names. If stricter isolation is required later, use signed URLs issued by a Cloud Function.
- Orphan cleanup: if Firestore write fails after a successful upload, best-effort `deleteObject(storagePath)` in `catch`.

---

## 5. Service layer

New `src/services/contentService.ts` (keeps `firestoreService` for users/requests):

```ts
listenMaterials({ semester, deptCode?, category? }, cb)
uploadMaterial(file, meta, onProgress)   // uploadBytesResumable -> then addDoc
deleteMaterial(id)                        // delete storage object + doc + audit
listenAnnouncements({ semester, includeDrafts }, cb)
saveAnnouncement(payload, { publishNow | scheduleAt })
deleteAnnouncement(id)
listenTimetable({ semester, deptCode, batch }, cb)
upsertSlot(slot) / deleteSlot(id)
listenExamNotices({ semester }, cb) / saveExamNotice(...)
listenRoster({ semester, deptCode, courseCode }, cb)   // joins users + marks + attendance
commitMarksBatch(rows)   // check max 500 writes per batch; chunk if needed
commitAttendanceBatch(rows)
saveFees(records)
logAudit(entry)          // fire-and-forget; never blocks the mutation UI
```

All listeners return `unsubscribe` and use the existing `handleFirestoreError` wrapper. Writes run the mutation first, then `logAudit`; failures surface via toast, not console-only.

Type additions go in `src/types.ts`: `DeptCode`, `Announcement`, `ExamNoticeV2`, `MarksRecord`, `AttendanceRecord`, `FeeRecord`, `AuditLogEntry`, plus new optional fields on `StudyMaterial` and `TimetableSlot`.

---

## 6. UI plan (`ContentStudioView.tsx`)

Matches `code (4).html` with existing Obsidian tokens (no new palette/utilities).

Layout:

1. Command header — breadcrumb "Admin Console / Content Studio", title "Academic Content & Operations Studio", `KTU 2024` chip, actions: New Upload, Export Snapshot.
2. Semester selector — pills `ALL`, `S1`..`S8`; selection is the page-level state and drives KPIs + all tabs (`ALL` shows aggregate counts).
3. KPI strip — Enrolled Students, Course Files, Attendance Compliance, Series Status (computed from live data, not mockup constants).
4. Tab bar (glass, `rounded-xl`, active = `bg-primary-container text-on-primary-container`):
   - `folder_special` Study Materials & Syllabus (+count)
   - `campaign` Announcements & Notices (+live count)
   - `calendar_view_week` Timetable & Slot Matrix
   - `assignment_turned_in` Marks & Internal Assessments
   - `verified_user` Attendance Tracking & Logs

Component tree:

```
ContentStudioView
├─ StudioHeader (semester pills, KPIs)
├─ StudioTabs
├─ MaterialsTab
│  ├─ UnifiedUploadCard (drag/drop -> UploadModal, storage meter)
│  ├─ MaterialsToolbar (search + category chips)
│  └─ MaterialsTable (Resource | Course | Category | Semester | Uploaded | Size | Actions)
├─ AnnouncementsTab
│  ├─ AnnouncementComposer (title, type chips, scope, body, publish/schedule toggle)
│  ├─ AnnouncementLivePreview (BADGE / title / scope / body)
│  └─ AnnouncementList (edit, unpublish, delete)
├─ TimetableTab
│  ├─ TimetableToolbar (section chip, Add Period, Export CSV)
│  └─ TimetableGrid (sticky day column, P1..P6; cell click -> SlotEditorPopover)
├─ MarksTab
│  ├─ RosterToolbar (subject select, batch select, KTU 75% benchmark chip)
│  ├─ RosterTable (roll, name, S1, S2, assignment, total, attendance %, flag)
│  └─ CommitBatchButton (batch write + audit + dirty-state guard)
└─ AttendanceAuditTab
   ├─ AuditKpis (24h modifications, integrity, admin sessions)
   ├─ ComplianceTable (student, held, attended, %, "<85%" flag)
   └─ AuditLogTable (actor, action, target, summary, IP, time)
Shared: UploadModal, DeleteConfirmModal, Toast
```

Behavior details:

- Upload modal tabs: Study Material / Timetable Matrix / Marks & Attendance CSV. File accept: PDF, DOCX, PPTX, ZIP (45 MB). Fields: title, target semester, course, batch scope, classification. Show per-file progress; disable submit until upload completes.
- All numbers formatted with `font-mono` / `tabular-nums`; empty states reuse the glass panel style.
- Optimistic UI is not used for admin mutations; show a spinner on the row/button and re-render from the live listener.
- Timetable export: CSV first (no PDF dependency); print stylesheet can follow.
- Roster commit validates `0 <= marks <= maxMarks` and attendance `attended <= held` before writing.

---

## 7. Navigation wiring

- Add `'content-studio'` to the `NavTab` union in `Sidebar.tsx`/`App.tsx`.
- Extend CONTROL ROOM entries: Admin Overview, Approvals Queue, Students Directory, Content Studio, Audit Logs, Email Logs.
- `AdminPortalView` gains an `initialTab?: 'APPROVALS' | 'STUDENTS' | 'REQUESTS' | 'EMAIL_LOGS' | 'AUDIT_LOGS'` prop; App passes the sub-tab for the queue/directory/log entries. Content Studio is a separate view (do not stuff a 1500-line file further).
- `App.tsx` renders `ContentStudioView` only when `role === 'ADMIN'`; student nav never exposes it.

---

## 8. Student-facing consumption (follow-up inside Phase D)

- `DashboardView` announcements: replace derived list with `listenAnnouncements` limited to `PUBLISHED`, `semester in ['ALL', user.semester]`, `publishAt <= now`, sort pinned then newest, limit 5.
- Timetable: `listenTimetable({ semester: user.semester, deptCode: user.deptCode })`; drop "first slot per day" fallback once real rows exist.
- Attendance/marks/fees KPI cards: read from `attendance`, `marks`, `fees` for the signed-in uid instead of seeded `AcademicRecord`.

---

## 9. Delivery order

| Step | Deliverable | Acceptance |
| --- | --- | --- |
| D1 | `types.ts` additions + `contentService.ts` + `contentId` helpers + `logAudit` | `tsc` passes; no UI changes |
| D2 | `ContentStudioView` shell (header, semester pills, KPI strip, tabs, empty states) + nav wiring | screencap matches mockup layout; tab switching works |
| D3 | Materials tab: Storage upload (progress, 45 MB, type checks), list/search/filter/delete | upload a real PDF, appears for admins; storage object exists; delete removes both |
| D4 | Announcements tab + dashboard consumption | published announcement shows on student dashboard; draft does not |
| D5 | Timetable grid + slot editor | add/edit/delete slot persists with semester/dept/batch |
| D6 | Marks & Attendance tabs + roster commit + audit log view | batch commit persists; audit entry created; validation blocks bad values |
| D7 | Cleanup: remove seed fallbacks, add `firestore.indexes.json`, docs | build/lint clean; two screenshots attached |

D1 can land before Firebase Storage is enabled; D3 is the first step that needs Storage turned on in the console.

---

## 10. Open decisions / blockers

1. Firebase Storage: must be enabled in `agile-depot-wlczw` and rules deployed — requires the user's Google login (still blocked).
2. Admin custom claims: need an Admin SDK script (`scripts/set-admin-claim.mjs`) with a service account key, or manual claim set in console. Until then, admin checks remain client-side (`TODO(security)`).
3. Firestore rules/index deploy: also needs login. Drafts above are ready to paste when unblocked.
4. Marks/attendance source of truth: Phase D writes per-student collections; decide whether `AcademicRecord.gpa` stays a cached aggregate or is computed on read (recommend computed on read for now, cached later).

Recommended defaults: Storage read = authenticated (app-level semester filtering), admin role via custom claims, Content Studio as its own route, CSV export before PDF.
