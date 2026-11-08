import { User, StudentStatus, AcademicRecord, TimetableSlot, StudyMaterial, Classmate, ProfileEditRequest, AcademicRecommendation, ExamNotice, Department, Course, AcademicYear, TimetableDefinition, ExamNoticeRecord } from './types';

export const api = {
  // Authentication
  async login(identifier: string, password?: string, role?: string): Promise<{ success: boolean; user?: User; token?: string; message: string }> {
    const res = await fetch('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password, role }),
    });
    return res.json();
  },

  async register(data: {
    name: string;
    email: string;
    studentId: string;
    password?: string;
    department?: string;
    semester?: number;
    phone?: string;
    address?: string;
  }): Promise<{ success: boolean; user?: User; message: string }> {
    const res = await fetch('/api/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  // Students & Users
  async getStudents(params?: { status?: string; role?: string }): Promise<{ success: boolean; data: User[] }> {
    const query = new URLSearchParams();
    if (params?.status) query.append('status', params.status);
    if (params?.role) query.append('role', params.role);
    const res = await fetch(`/api/v1/students?${query.toString()}`);
    return res.json();
  },

  async getStudentById(id: string): Promise<{ success: boolean; data: User }> {
    const res = await fetch(`/api/v1/students/${id}`);
    return res.json();
  },

  async updateStudent(
    id: string,
    updates: Partial<User> & { rejectionReason?: string; freezeReason?: string; unfreezeReason?: string; performedBy?: string }
  ): Promise<{ success: boolean; data: User; message: string }> {
    const res = await fetch(`/api/v1/students/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    return res.json();
  },

  async deleteStudent(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/v1/students/${id}`, {
      method: 'DELETE',
    });
    return res.json();
  },

  async getAdminActionLogs(): Promise<{ success: boolean; count: number; data: any[] }> {
    const res = await fetch('/api/v1/admin/action-logs');
    return res.json();
  },

  async getEmailLogs(): Promise<{ success: boolean; count: number; data: any[] }> {
    const res = await fetch('/api/v1/admin/email-logs');
    return res.json();
  },

  // Academic Records
  async getAcademicRecord(studentId: string): Promise<{ success: boolean; data: AcademicRecord; examNotice: ExamNotice }> {
    const res = await fetch(`/api/v1/academic-record/${studentId}`);
    return res.json();
  },

  // Timetable
  async getTimetable(): Promise<{ success: boolean; data: TimetableSlot[] }> {
    const res = await fetch('/api/v1/timetable');
    return res.json();
  },

  // Classmates
  async getClassmates(query?: string): Promise<{ success: boolean; data: Classmate[] }> {
    const url = query ? `/api/v1/classmates?query=${encodeURIComponent(query)}` : '/api/v1/classmates';
    const res = await fetch(url);
    return res.json();
  },

  // Study Materials
  async getMaterials(category?: string, search?: string): Promise<{ success: boolean; data: StudyMaterial[] }> {
    const q = new URLSearchParams();
    if (category) q.append('category', category);
    if (search) q.append('search', search);
    const res = await fetch(`/api/v1/materials?${q.toString()}`);
    return res.json();
  },

  async uploadMaterial(material: Partial<StudyMaterial>): Promise<{ success: boolean; data: StudyMaterial; message: string }> {
    const res = await fetch('/api/v1/materials', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(material),
    });
    return res.json();
  },

  async deleteMaterial(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/v1/materials/${id}`, { method: 'DELETE' });
    return res.json();
  },

  // Profile Edit Request Workflow
  async getProfileRequests(): Promise<{ success: boolean; data: ProfileEditRequest[] }> {
    const res = await fetch('/api/v1/profile-requests');
    return res.json();
  },

  async submitProfileRequest(payload: {
    studentDbId: string;
    studentId: string;
    studentName: string;
    email: string;
    changes: { phone?: string; address?: string; name?: string };
    reason: string;
  }): Promise<{ success: boolean; data: ProfileEditRequest; message: string }> {
    const res = await fetch('/api/v1/profile-requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async updateProfileRequestStatus(
    id: string,
    status: 'APPROVED' | 'REJECTED',
    adminRemarks?: string
  ): Promise<{ success: boolean; data: ProfileEditRequest; message: string }> {
    const res = await fetch(`/api/v1/profile-requests/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, adminRemarks }),
    });
    return res.json();
  },

  // Self-Improvement & Recommendations
  async getRecommendations(): Promise<{ success: boolean; data: AcademicRecommendation[] }> {
    const res = await fetch('/api/v1/recommendations');
    return res.json();
  },

  async toggleRecommendation(id: string): Promise<{ success: boolean; data: AcademicRecommendation }> {
    const res = await fetch(`/api/v1/recommendations/${id}/toggle`, { method: 'PUT' });
    return res.json();
  },

  // ---------------------------------------------------------------------------
  // College-wide administration
  // ---------------------------------------------------------------------------
  async getDepartments(): Promise<{ success: boolean; data: Array<Department & { courseCount?: number; timetableCount?: number; studentCount?: number }> }> {
    const res = await fetch('/api/v1/departments');
    return res.json();
  },

  async createDepartment(payload: Partial<Department>): Promise<{ success: boolean; data: Department; message: string }> {
    const res = await fetch('/api/v1/departments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async updateDepartment(code: string, payload: Partial<Department>): Promise<{ success: boolean; data: Department; message: string }> {
    const res = await fetch(`/api/v1/departments/${encodeURIComponent(code)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async deleteDepartment(code: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/v1/departments/${encodeURIComponent(code)}`, { method: 'DELETE' });
    return res.json();
  },

  async getCourses(params?: { deptCode?: string; semester?: number | 'ALL'; type?: string; search?: string }): Promise<{ success: boolean; count: number; data: Course[] }> {
    const query = new URLSearchParams();
    if (params?.deptCode) query.append('deptCode', params.deptCode);
    if (params?.semester !== undefined) query.append('semester', String(params.semester));
    if (params?.type) query.append('type', params.type);
    if (params?.search) query.append('search', params.search);
    const res = await fetch(`/api/v1/courses?${query.toString()}`);
    return res.json();
  },

  async createCourse(payload: Partial<Course>): Promise<{ success: boolean; data: Course; message: string }> {
    const res = await fetch('/api/v1/courses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async updateCourse(id: string, payload: Partial<Course>): Promise<{ success: boolean; data: Course; message: string }> {
    const res = await fetch(`/api/v1/courses/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async deleteCourse(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/v1/courses/${id}`, { method: 'DELETE' });
    return res.json();
  },

  async getAcademicYears(): Promise<{ success: boolean; data: AcademicYear[] }> {
    const res = await fetch('/api/v1/academic-years');
    return res.json();
  },

  async createAcademicYear(payload: Partial<AcademicYear>): Promise<{ success: boolean; data: AcademicYear; message: string }> {
    const res = await fetch('/api/v1/academic-years', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async updateAcademicYear(id: string, payload: Partial<AcademicYear>): Promise<{ success: boolean; data: AcademicYear; message: string }> {
    const res = await fetch(`/api/v1/academic-years/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async deleteAcademicYear(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/v1/academic-years/${id}`, { method: 'DELETE' });
    return res.json();
  },

  async getTimetables(params?: { deptCode?: string; semester?: number | 'ALL'; academicYear?: string }): Promise<{ success: boolean; count: number; data: TimetableDefinition[] }> {
    const query = new URLSearchParams();
    if (params?.deptCode) query.append('deptCode', params.deptCode);
    if (params?.semester !== undefined) query.append('semester', String(params.semester));
    if (params?.academicYear) query.append('academicYear', params.academicYear);
    const res = await fetch(`/api/v1/timetables?${query.toString()}`);
    return res.json();
  },

  async createTimetable(payload: Partial<TimetableDefinition>): Promise<{ success: boolean; data: TimetableDefinition; message: string }> {
    const res = await fetch('/api/v1/timetables', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async updateTimetable(id: string, payload: Partial<TimetableDefinition>): Promise<{ success: boolean; data: TimetableDefinition; message: string }> {
    const res = await fetch(`/api/v1/timetables/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async deleteTimetable(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/v1/timetables/${id}`, { method: 'DELETE' });
    return res.json();
  },

  async getTimetableSlots(id: string): Promise<{ success: boolean; count: number; data: TimetableSlot[] }> {
    const res = await fetch(`/api/v1/timetables/${id}/slots`);
    return res.json();
  },

  async saveTimetableSlot(id: string, payload: Partial<TimetableSlot>): Promise<{ success: boolean; data: TimetableSlot; message: string }> {
    const res = await fetch(`/api/v1/timetables/${id}/slots`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async deleteTimetableSlot(id: string, slotId: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/v1/timetables/${id}/slots/${slotId}`, { method: 'DELETE' });
    return res.json();
  },

  async getExamNotices(params?: { deptCode?: string; semester?: number | 'ALL'; academicYear?: string; published?: boolean; search?: string }): Promise<{ success: boolean; count: number; data: ExamNoticeRecord[] }> {
    const query = new URLSearchParams();
    if (params?.deptCode) query.append('deptCode', params.deptCode);
    if (params?.semester !== undefined) query.append('semester', String(params.semester));
    if (params?.academicYear) query.append('academicYear', params.academicYear);
    if (params?.published !== undefined) query.append('published', String(params.published));
    if (params?.search) query.append('search', params.search);
    const res = await fetch(`/api/v1/exam-notices?${query.toString()}`);
    return res.json();
  },

  async createExamNotice(payload: Partial<ExamNoticeRecord>): Promise<{ success: boolean; data: ExamNoticeRecord; message: string }> {
    const res = await fetch('/api/v1/exam-notices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async updateExamNotice(id: string, payload: Partial<ExamNoticeRecord>): Promise<{ success: boolean; data: ExamNoticeRecord; message: string }> {
    const res = await fetch(`/api/v1/exam-notices/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async deleteExamNotice(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/v1/exam-notices/${id}`, { method: 'DELETE' });
    return res.json();
  },

  async getUsers(params?: { role?: string; status?: string; search?: string }): Promise<{ success: boolean; count: number; data: User[] }> {
    const query = new URLSearchParams();
    if (params?.role) query.append('role', params.role);
    if (params?.status) query.append('status', params.status);
    if (params?.search) query.append('search', params.search);
    const res = await fetch(`/api/v1/users?${query.toString()}`);
    return res.json();
  },

  async updateUserRole(id: string, role: string, performedBy?: string): Promise<{ success: boolean; data: User; message: string }> {
    const res = await fetch(`/api/v1/users/${id}/role`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role, performedBy }),
    });
    return res.json();
  },
};
