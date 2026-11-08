# BMCE NOVA — Admin Console Architecture (College-Wide)

Status: approved direction, implementation in progress.
Scope: replace the student-dashboard-shaped admin area with a dedicated
college management console. The Student Dashboard is not part of this rewrite.

---

## 1. Audit of the current state

### 1.1 What exists today

| Area | Location | Behaviour |
| --- | --- | --- |
| Admin shell | `src/components/Sidebar.tsx` | Administrators see the full **Student Node** navigation (Dashboard, Profile, Timetable, Classmates, Resources, AI Assistant) *plus* a small **Control Room** group. |
| Admin console | `src/components/AdminPortalView.tsx` | One 1,589-line component. Every tab renders the same hero header + four KPI cards + tab strip. Tabs: Approvals, Students Directory, Profile Requests, Email Logs, Audit Logs. |
| Content Studio | `src/components/content-studio/*` | Semester-pill mega-page with materials, announcements, timetable, marks, attendance. Assumes one department (`ALL`/`CSE`) and one semester at a time; timetable slots carry the semester inside each slot rather than belonging to a named timetable. |
| Data | `server.ts`, `server/initialData.ts`, Firestore | Users + materials + timetable live in both an in-memory Express store and Firestore. Academic structure (departments, courses, academic years, timetable definitions, exam schedules) does not exist as first-class data. |
| Auth | `AuthContext.tsx`, `server.ts` | Admin access is decided by a hard-coded email and an admin login branch that skips password verification. Not in scope here, tracked as security item N-03. |

### 1.2 Duplicated / misplaced student features in the admin area

| Feature | Problem | Decision |
| --- | --- | --- |
| Student Node navigation | Admin can open Dashboard, own timetable, classmates, profile, AI assistant as if they were a student. | Remove for administrators. Admin gets its own navigation only. |
| Personal KPI cards (CGPA, attendance, fee pending, backlogs) | Student data, not administrative data. | Not present in the new console; overview uses college aggregates. |
| `ClassmatesView` for admin | A student roster view, no management controls. | Removed. Roster management lives in Students. |
| `TimetableView` for admin | Read-only single timetable. | Replaced by Timetables management (multiple definitions + slot editor). |
| AI Assistant for admin | Student-facing recommendation engine. | Removed from admin. |
| Single timetable assumption | `initialTimetable` has no dept/academic-year/timetable identity; timetable tab keys slots by semester only. | Introduce `TimetableDefinition` (dept + semester + batch + section + academic year) and slots owned by a definition. |
| One header/KPI strip on every tab | Every page looks like the same dashboard with a different body. | Each page owns its header, metrics, filters and layout. |
| One department assumption | Filters and seeds are CSE/5th-semester centric. | Departments and courses are managed data; all admin queries accept dept + semester + academic year. |

### 1.3 Reusable assets

- Obsidian Cockpit design tokens, glass utilities, typography and icon system.
- `firestoreService` student lifecycle actions (approve, reject, freeze, unfreeze, delete, profile requests).
- `api` backend endpoints for students, profile requests, email logs, action logs, materials.
- `MarksTab` and `AttendanceTab` (semester-scoped registers) — reused under Assessments.
- `AnnouncementsTab` (composer, schedule, preview, archive) — reused under Announcements.
- Existing CSV export helpers and modals.

### 1.4 Data / backend gaps

1. No departments, courses, academic years, batches, sections or timetable definitions.
2. No exam notice management (types exist, no storage or UI).
3. User roles are effectively binary (STUDENT/ADMIN); FACULTY exists in seed but there is no role administration.
4. Content collections (`announcements`, `marks`, `attendance`, `fees`, `auditLogs`) are still denied by deployed Firestore rules; live writes need rules deployment.
5. Firebase Storage is not enabled, so file uploads inside Content Library are blocked.

---

## 2. Target information architecture

Administrators see a single **College Console** navigation. Students keep the
existing Student Node navigation.

```
College Console
├─ Overview              College-wide analytics + action queue
├─ Students              Lifecycle directory (search/filter/bulk/actions)
├─ Approvals             Registration queue + profile change verification
├─ Users & Roles         Students, faculty, administrators, permissions
├─ Academic Structure    Departments, courses, academic years
├─ Timetables            Multiple timetable definitions + slot editor
├─ Content Library       Materials repository management
├─ Announcements         College/department/semester notices
├─ Examinations          Exam notices, series, schedules
├─ Assessments           Internal marks + attendance registers
├─ Audit Trail           Administrative action log
└─ Email Logs            Institutional delivery log
```

Rules:

- An administrator never sees Student Node navigation.
- A student never sees College Console navigation and receives a 403 view for
  any `admin-*` route.
- Each page has a purpose-specific layout. No shared "KPI + tab strip" template.
- Empty states and loading states are explicit on every page.
- All mutating controls call a real endpoint/service or are visibly disabled
  with the exact blocker (no dead buttons).

---

## 3. Page specifications

### 3.1 Overview

Purpose: answer "what is happening across the college right now".

- Header: academic-year selector, last-sync timestamp, `Register Student` action.
- Metrics: total students, active users, pending registrations, departments,
  active courses, content assets, timetable coverage, published exams.
- Department distribution: horizontal bars with student counts and share.
- Semester distribution: S1–S8 bars.
- Registration funnel: pending / active / frozen / rejected with counts.
- Action queue: pending registrations + pending profile changes, each with a
  link to Approvals.
- Recent administrative actions (last 8) from the action-log endpoint.
- Data hygiene: departments without courses, timetables without slots,
  students without department/semester.

### 3.2 Students

Purpose: run the student lifecycle at college scale.

- Search by name / roll ID / email / phone.
- Filters: department, semester, status, batch/section (when present).
- Sortable table, page size 10/25/50, pagination with range text.
- Row selection + bulk approve / bulk freeze / bulk export / bulk delete
  (guarded by a confirmation dialog).
- Row actions: inspect, approve, reject, freeze, unfreeze, delete.
- Single-student registration modal with validation.
- CSV export of filtered or selected rows.
- Real API calls: `PUT/DELETE /api/v1/students/:id`, Firestore sync.

### 3.3 Approvals

Purpose: process onboarding and record-change verification.

- Two independent queues: Registration approvals and Profile change requests.
- Registration queue: applicant identity, department/semester, submitted date,
  documents/address, approve + send activation email, reject with reason.
- Profile queue: field-level diff (current → requested), student note,
  approve & commit, reject with remarks.
- Counts, empty states, audit feedback.

### 3.4 Users & Roles

Purpose: account and permission administration.

- Metrics: students, faculty, administrators, restricted accounts.
- Filter by role, status, department; search.
- Table: identity, role, department, status, last login, created date.
- Role change modal (STUDENT / FACULTY / ADMIN) with confirmation.
- Status action (freeze/activate) reuses lifecycle service.
- Server rules: cannot demote the last administrator; cannot change own role.

### 3.5 Academic Structure

Purpose: manage the hierarchy the rest of the console depends on.

- Tabs: Departments, Courses, Academic Years.
- Departments: code, name, short name, HOD, established year, status.
  Create/edit/delete; deletion blocked when courses or timetables reference it.
- Courses: code, title, department, semester, credits, type
  (Theory/Lab/Elective/Project), academic year, faculty, status.
  Filters by department/semester/type/search; create/edit/delete.
- Academic years: label, start/end dates, active status.

### 3.6 Timetables

Purpose: manage many timetables, not one college timetable.

- Definition table: name, department, semester, batch, section, academic year,
  status (DRAFT/ACTIVE/ARCHIVED), slot count, last updated.
- Create/edit/duplicate/delete definitions.
- Open editor: weekly MON–FRI grid with 7 periods, scoped to the definition.
- Click an empty cell to add a slot; click a slot to edit or delete.
- Slot fields: day, period, time, subject code/name, room, faculty, lab flag.
- CSV export of the definition.
- Deleting a definition requires confirmation and removes its slots.

### 3.7 Content Library

Purpose: manage the academic resource repository.

- Filters: search, department, semester, category, uploader.
- Table: title, course, category, scope, size, uploads, date, actions.
- Add resource: metadata + external URL (works without Storage).
- File upload: disabled with an explicit "Firebase Storage not enabled" notice
  until Storage is configured (tracked blocker).
- Delete with confirmation; removes Firestore record (and Storage object when
  a storage path exists).
- Export filtered inventory CSV.

### 3.8 Announcements

Purpose: publish targeted institutional communication.

- Composer: title, body, type (exam/fee/general/holiday/placement), priority,
  pin, department, batch, semester scope, publish now or schedule.
- Live preview card and archive list with publish/delete.
- Existing Firestore write blocker is surfaced when a write fails; the page
  remains functional once content rules are deployed.

### 3.9 Examinations

Purpose: plan and publish exam notices per cohort.

- Filters: department, semester, academic year, published state, search.
- Table: title, series, scope, dates, schedule entries, status, actions.
- Create/edit form with repeatable schedule rows (date, start, end, subject,
  venue), publish toggle, delete with confirmation.
- Empty state explains how to create the first exam notice.

### 3.10 Assessments

Purpose: maintain internal marks and attendance registers.

- Scope selector: department + semester (numeric, required).
- Internal tabs: Marks Register and Attendance Register.
- Reuses `MarksTab` and `AttendanceTab` after their scope props are satisfied.
- Explicit blocker note when content Firestore rules are not deployed.

### 3.11 Audit Trail / Email Logs

Purpose: accountability.

- Audit: timestamp, action, target, actor, reason, source; filters by action
  and search; export CSV.
- Email: recipient, subject, type, status, sent time; rendered HTML preview.

---

## 4. Data model additions

```ts
type DepartmentStatus = 'ACTIVE' | 'INACTIVE';

interface Department {
  code: string;            // 'CSE'
  name: string;            // 'Computer Science and Engineering'
  shortName: string;       // 'CSE'
  hod: string;
  established: number;
  status: DepartmentStatus;
}

type CourseType = 'THEORY' | 'LAB' | 'ELECTIVE' | 'PROJECT';

interface Course {
  id: string;
  code: string;            // 'CST301'
  name: string;
  deptCode: string;
  semester: number;
  credits: number;
  type: CourseType;
  academicYear: string;    // '2026-27'
  facultyName?: string;
  status: 'ACTIVE' | 'INACTIVE';
}

interface AcademicYear {
  id: string;
  label: string;           // '2026-27'
  startDate: string;
  endDate: string;
  status: 'ACTIVE' | 'ARCHIVED';
}

interface TimetableDefinition {
  id: string;
  name: string;
  deptCode: string;
  semester: number;
  batch: 'ALPHA' | 'BETA' | 'ALL';
  section: string;         // 'A'
  academicYear: string;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  createdAt: string;
  updatedAt: string;
}

// TimetableSlot gains:
// timetableId: string
// academicYear?: string
// batch? / section? (already partially present)

interface ExamNoticeRecord {
  id: string;
  title: string;
  series: string;          // 'Series I' | 'Series II' | 'Model'
  deptCode: string;
  semester: number;
  academicYear: string;
  startDate: string;
  endDate: string;
  schedule: ExamScheduleEntry[];
  published: boolean;
  createdAt: string;
  updatedAt: string;
}
```

Relationship rules:

- `User.department` is free text today; new records store the canonical
  department name and an optional `deptCode`.
- `Course.deptCode` references `Department.code`.
- `TimetableDefinition.deptCode` references `Department.code`; slots reference
  `TimetableDefinition.id`.
- `ExamNoticeRecord.deptCode` references `Department.code`.
- Deleting a department is rejected while courses/timetables reference it.

---

## 5. Service layer

New Express endpoints (in-memory stores for the local demo, Firestore-ready):

```
GET/POST/PUT/DELETE /api/v1/departments
GET/POST/PUT/DELETE /api/v1/courses
GET                /api/v1/academic-years
GET/POST/PUT/DELETE /api/v1/timetables
GET/POST           /api/v1/timetables/:id/slots
DELETE             /api/v1/timetables/:id/slots/:slotId
GET/POST/PUT/DELETE /api/v1/exam-notices
GET                /api/v1/users
PUT                /api/v1/users/:id/role
```

Existing endpoints reused unchanged:

```
GET/PUT/DELETE /api/v1/students/:id
GET            /api/v1/admin/action-logs
GET            /api/v1/admin/email-logs
POST/DELETE    /api/v1/materials
```

Client additions live in `src/api.ts`; types live in `src/types.ts`.

---

## 6. Admin shell and routing

- `NavTab` becomes:
  `dashboard | profile | timetable | classmates | resources | self-improvement |`
  `admin-overview | admin-students | admin-approvals | admin-users |`
  `admin-academics | admin-timetables | admin-content | admin-announcements |`
  `admin-exams | admin-assessments | admin-audit | admin-email | architecture-guide`
- `Sidebar` renders `STUDENT_NAV` for students and `ADMIN_NAV` for admins.
  `architecture-guide` stays available to both under a Project section.
- `AdminConsoleView` receives the active section and dispatches to a page
  component. No legacy hero/KPI/tab strip is rendered across pages.
- Admin default route is `admin-overview`.
- Student guard rejects every `admin-*` route with the existing 403 view.

---

## 7. Security and deployment notes (tracked, not silently skipped)

1. Firestore content rules (`announcements`, `marks`, `attendance`, `fees`,
   `auditLogs`, `examNotices`) still need deployment — writes from the console
   will surface the failure until then.
2. Admin identity must move from hard-coded email + password-skip to custom
   claims / Firebase Auth ID-token verification (N-03, N-02).
3. `users` collection is world-writable (N-01); it must be tightened before
   production. The new console assumes this will be fixed.
4. Firebase Storage must be enabled for real file uploads (Content Library).
5. New entities are stored in the local Express store for the demo and are
   shaped for Firestore migration (`departments`, `courses`, `academicYears`,
   `timetableDefinitions`, `examNotices`).

---

## 8. Delivery order

1. Types + server stores/endpoints + API client.
2. Admin shell, navigation separation, shared UI primitives.
3. Overview, Students, Approvals, Users & Roles.
4. Academic Structure, Timetables (definitions + editor).
5. Content Library, Announcements, Examinations, Assessments.
6. Audit + Email pages.
7. Lint/build, screenshots of every page, dead-control pass.
8. Reconcile uncommitted Phase D6 work and commit per checkpoint.
