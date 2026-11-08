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
  semester?: number;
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
  day: 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI';
  time: string; // e.g. "9:10 - 9:50"
  subjectCode: string;
  subjectName: string;
  room: string;
  facultyName: string;
  periodIndex: number;
}

export interface StudyMaterial {
  id: string;
  title: string;
  subjectCode: string;
  subjectName: string;
  category: 'Notes' | 'Lecture Slides' | 'KTU Question Bank' | 'Lab Manual' | 'Syllabus';
  semester: number;
  uploadedBy: string;
  uploadedRole: string;
  uploadDate: string;
  fileSize: string;
  fileType: 'pdf' | 'docx' | 'pptx';
  downloadUrl: string;
  fileUrl?: string;
  description: string;
  downloadCount: number;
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
