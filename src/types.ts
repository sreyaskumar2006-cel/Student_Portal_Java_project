export type Role = 'STUDENT' | 'FACULTY' | 'ADMIN';

export type StudentStatus = 'PENDING' | 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'REJECTED' | 'FROZEN';

export interface AdminActionLog {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  action: 'FREEZE' | 'UNFREEZE' | 'APPROVE' | 'REJECT' | 'DELETE';
  reason?: string;
  performedBy: string;
  performedAt: string;
}

export interface EmailLogEntry {
  id: string;
  recipientEmail: string;
  recipientName: string;
  subject: string;
  type: 'REGISTRATION_CONFIRMATION' | 'ACCOUNT_APPROVED' | 'ACCOUNT_REJECTED';
  sentAt: string;
  status: 'DELIVERED' | 'DISPATCHED_SANDBOX' | 'FAILED';
  previewHtml?: string;
  error?: string;
}

export interface User {
  id: string;
  studentId?: string; // e.g. BMC24CS083
  facultyId?: string; // e.g. FAC-CSE-102
  name: string;
  email: string;
  role: Role;
  status: StudentStatus;
  department: string;
  deptCode?: string;
  semester?: number;
  batch?: 'ALPHA' | 'BETA' | 'ALL';
  section?: string;
  academicYear?: string;
  rollNo?: number;
  phone?: string;
  address?: string;
  avatarUrl?: string;
  enrolledDate: string;
  lastLogin?: string;
  passwordHash?: string;
  rejectionReason?: string;
  approvedAt?: string;
  approvedBy?: string;
  freezeReason?: string;
  frozenAt?: string;
  frozenBy?: string;
}

export interface AcademicRecord {
  studentId: string;
  gpa: number;
  attendancePercentage: number;
  backlogs: number;
  feePending: number;
  totalFee: number;
  lastExamGrade: string;
  semester: number;
  attendanceBreakdown: {
    subjectCode: string;
    subjectName: string;
    totalClasses: number;
    attendedClasses: number;
    percentage: number;
  }[];
  grades: {
    subjectCode: string;
    subjectName: string;
    credits: number;
    internal1: number;
    internal2: number;
    assignment: number;
    totalInternal: number;
    grade: string;
  }[];
}

export interface ProfileEditRequest {
  id: string;
  studentDbId: string;
  studentId: string;
  studentName: string;
  email: string;
  requestedAt: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reason?: string;
  changes: {
    name?: string;
    phone?: string;
    address?: string;
    email?: string;
  };
  adminRemarks?: string;
}

export interface TimetableSlot {
  id: string;
  timetableId?: string;
  day: 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI';
  time: string; // e.g. "9:10 - 9:50"
  subjectCode: string;
  subjectName: string;
  room: string;
  facultyName: string;
  periodIndex: number;
  semester?: SemesterScope;
  deptCode?: DeptCode;
  batch?: BatchScope;
  section?: string;
  academicYear?: string;
  startTime?: string;
  endTime?: string;
  isLab?: boolean;
}

export interface StudyMaterial {
  id: string;
  title: string;
  subjectCode: string;
  subjectName: string;
  category: 'Notes' | 'Lecture Slides' | 'KTU Question Bank' | 'Lab Manual' | 'Syllabus'
    | 'Lecture Notes' | 'Question Papers' | 'Lab Manuals' | 'Internal Series Marksheet'
    | 'Attendance Registry Log';
  semester: SemesterScope;
  uploadedBy: string;
  uploadedRole: string;
  uploadDate: string;
  fileSize: string;
  fileType: 'pdf' | 'docx' | 'pptx';
  downloadUrl: string;
  fileUrl?: string;
  fileUrlExpiresAt?: string;
  description: string;
  downloadCount: number;
  courseName?: string;
  deptCode?: DeptCode;
  batch?: BatchScope;
  fileName?: string;
  fileSizeBytes?: number;
  mimeType?: string;
  storagePath?: string;
  sha256?: string;
  uploadedByName?: string;
}

export interface Classmate {
  id: string;
  rollNo: number;
  studentId: string;
  name: string;
  department: string;
  semester: number;
  email: string;
  phone: string;
  attendance: number;
  gpa: number;
  avatarBg: string;
}

export interface AcademicRecommendation {
  id: string;
  category: 'Focus Area' | 'Exam Prep' | 'Skill Boost' | 'Attendance Alert';
  title: string;
  description: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  relatedSubject?: string;
  suggestedAction: string;
  completed: boolean;
}

export interface ExamNotice {
  id: string;
  title: string;
  subject: string;
  date: string;
  time: string;
  hall: string;
  syllabusCovered: string;
}

// ---------------------------------------------------------------------------
// Phase D content model: semester-scoped academic content
// ---------------------------------------------------------------------------

export type SemesterScope = number | 'ALL';
export type DeptCode = 'CSE' | 'AIDS' | 'ECE' | 'EEE' | 'ME' | 'CE' | 'ALL';
export type BatchScope = 'ALPHA' | 'BETA' | 'ALL';

export interface ContentScope {
  semester: SemesterScope;
  deptCode: DeptCode;
  batch: BatchScope;
}

export type AnnouncementType =
  | 'EXAM_DIRECTIVE'
  | 'FEE_NOTICE'
  | 'GENERAL'
  | 'HOLIDAY'
  | 'PLACEMENT';

export type AnnouncementStatus = 'DRAFT' | 'SCHEDULED' | 'PUBLISHED';

export interface Announcement extends ContentScope {
  id: string;
  title: string;
  body: string;
  type: AnnouncementType;
  priority: 'HIGH' | 'NORMAL';
  pinned: boolean;
  status: AnnouncementStatus;
  publishAt: string;
  expiresAt?: string;
  authorUid: string;
  authorName: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExamScheduleEntry {
  date: string;
  startTime: string;
  endTime: string;
  subjectCode: string;
  subjectName: string;
  venue: string;
}

export interface ExamNoticeRecord {
  id: string;
  title: string;
  series: string;
  semester: SemesterScope;
  deptCode: DeptCode;
  academicYear?: string;
  startDate: string;
  endDate: string;
  schedule: ExamScheduleEntry[];
  hallTicketUrl?: string;
  published: boolean;
  authorUid: string;
  createdAt: string;
  updatedAt: string;
}

export type SeriesCode = 'S1' | 'S2' | 'ASSIGNMENT';

export interface MarksRecord extends ContentScope {
  id: string;
  studentUid: string;
  studentId: string;
  studentName: string;
  rollNo?: number;
  courseCode: string;
  courseName: string;
  series: SeriesCode;
  marks: number;
  maxMarks: number;
  updatedBy: string;
  updatedAt: string;
}

export interface AttendanceRecord extends ContentScope {
  id: string;
  studentUid: string;
  studentId: string;
  studentName: string;
  courseCode: string;
  courseName: string;
  held: number;
  attended: number;
  percentage: number;
  updatedBy: string;
  updatedAt: string;
}

export type FeeStatus = 'PAID' | 'PARTIAL' | 'PENDING';

export interface FeeTransaction {
  txnId: string;
  amount: number;
  paidAt: string;
  mode: string;
}

export interface FeeRecord {
  id: string;
  studentUid: string;
  studentId: string;
  studentName: string;
  semester: SemesterScope;
  total: number;
  paid: number;
  dueDate: string;
  status: FeeStatus;
  transactions: FeeTransaction[];
  updatedBy: string;
  updatedAt: string;
}

export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'PUBLISH' | 'UPLOAD';

export interface AuditLogEntry {
  id: string;
  actorUid: string;
  actorName: string;
  action: AuditAction;
  targetCollection: string;
  targetId: string;
  summary: string;
  createdAt: string;
  source: 'client' | 'server';
  ip?: string;
  userAgent?: string;
}

// ---------------------------------------------------------------------------
// College-wide administration model
// ---------------------------------------------------------------------------

export type DepartmentStatus = 'ACTIVE' | 'INACTIVE';

export interface Department {
  code: string;
  name: string;
  shortName: string;
  hod: string;
  established: number;
  status: DepartmentStatus;
}

export type CourseType = 'THEORY' | 'LAB' | 'ELECTIVE' | 'PROJECT';

export interface Course {
  id: string;
  code: string;
  name: string;
  deptCode: string;
  semester: number;
  credits: number;
  type: CourseType;
  academicYear: string;
  facultyName?: string;
  status: 'ACTIVE' | 'INACTIVE';
}

export interface AcademicYear {
  id: string;
  label: string;
  startDate: string;
  endDate: string;
  status: 'ACTIVE' | 'ARCHIVED';
}

export type TimetableStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED';

export interface TimetableDefinition {
  id: string;
  name: string;
  deptCode: string;
  semester: number;
  batch: BatchScope;
  section: string;
  academicYear: string;
  status: TimetableStatus;
  createdAt: string;
  updatedAt: string;
  slotCount?: number;
}
