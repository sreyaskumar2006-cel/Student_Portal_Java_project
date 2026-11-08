import React, { useState, useEffect } from 'react';
import { User, StudentStatus, ProfileEditRequest, EmailLogEntry, AdminActionLog } from '../types';
import { firestoreService } from '../services/firestoreService';
import { api } from '../api';
import {
  ShieldCheck,
  UserCheck,
  Check,
  X,
  Search,
  UserPlus,
  Trash2,
  FileCheck2,
  CheckCircle2,
  Database,
  Download,
  Filter,
  Eye,
  Mail,
  Send,
  ArrowUpDown,
  RefreshCw,
  Clock,
  AlertCircle,
  FileSpreadsheet,
  Snowflake,
  ShieldAlert,
  History,
  Unlock,
  Lock,
} from 'lucide-react';

export type AdminPortalTab = 'APPROVALS' | 'STUDENTS' | 'REQUESTS' | 'EMAIL_LOGS' | 'AUDIT_LOGS';

interface AdminPortalViewProps {
  students: User[];
  requests: ProfileEditRequest[];
  initialTab?: AdminPortalTab;
  onRefreshAll?: () => void;
  onLogout?: () => void;
}

export const AdminPortalView: React.FC<AdminPortalViewProps> = ({
  students: propStudents,
  requests,
  initialTab = 'APPROVALS',
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<AdminPortalTab>(initialTab);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  // Local synced students list for instant UI updates
  const [students, setStudents] = useState<User[]>(propStudents);
  useEffect(() => {
    setStudents(propStudents);
  }, [propStudents]);

  // Track deletion in progress per student ID
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Search, Filter & Sort State for Students Directory
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [semesterFilter, setSemesterFilter] = useState('ALL');
  const [sortField, setSortField] = useState<'name' | 'studentId' | 'enrolledDate' | 'semester'>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Selected student for details inspection modal
  const [inspectStudent, setInspectStudent] = useState<User | null>(null);

  // Rejection modal state
  const [rejectingStudent, setRejectingStudent] = useState<User | null>(null);
  const [rejectReason, setRejectReason] = useState('Document verification mismatch or KTU registration mismatch.');
  const [isProcessingAction, setIsProcessingAction] = useState(false);

  // Freeze student account modal state
  const [freezingStudent, setFreezingStudent] = useState<User | null>(null);
  const [freezeReason, setFreezeReason] = useState('Suspicious login or unverified KTU registration details');

  // Email audit logs state
  const [emailLogs, setEmailLogs] = useState<EmailLogEntry[]>([]);
  const [selectedEmailPreview, setSelectedEmailPreview] = useState<EmailLogEntry | null>(null);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Admin action history logs state
  const [actionLogs, setActionLogs] = useState<AdminActionLog[]>([]);
  const [loadingActionLogs, setLoadingActionLogs] = useState(false);

  // Add student modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newStudentId, setNewStudentId] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newDept, setNewDept] = useState('Computer Science and Engineering');
  const [newSem, setNewSem] = useState('5');
  const [newPhone, setNewPhone] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch email audit logs from backend
  const fetchEmailLogs = async () => {
    setLoadingLogs(true);
    try {
      const res = await api.getEmailLogs();
      if (res.success && res.data) {
        setEmailLogs(res.data);
      }
    } catch (err) {
      console.warn('Could not fetch email logs:', err);
    } finally {
      setLoadingLogs(false);
    }
  };

  // Fetch admin action audit trail from backend
  const fetchActionLogs = async () => {
    setLoadingActionLogs(true);
    try {
      const res = await api.getAdminActionLogs();
      if (res.success && res.data) {
        setActionLogs(res.data);
      }
    } catch (err) {
      console.warn('Could not fetch admin action logs:', err);
    } finally {
      setLoadingActionLogs(false);
    }
  };

  useEffect(() => {
    fetchEmailLogs();
    fetchActionLogs();
  }, []);

  useEffect(() => {
    setActiveTab(initialTab);
    if (initialTab === 'EMAIL_LOGS') fetchEmailLogs();
    if (initialTab === 'AUDIT_LOGS') fetchActionLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTab]);

  const pendingStudents = students.filter(s => s.role === 'STUDENT' && s.status === 'PENDING');
  const activeStudents = students.filter(s => s.role === 'STUDENT' && s.status === 'ACTIVE');
  const rejectedStudents = students.filter(s => s.role === 'STUDENT' && s.status === 'REJECTED');
  const pendingRequests = requests.filter(r => r.status === 'PENDING');

  // Filtered & Sorted Students Directory
  const filteredStudents = students
    .filter(s => {
      // Role filter (students directory)
      if (s.role !== 'STUDENT' && statusFilter !== 'ALL') return false;

      // Status filter
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;

      // Department filter
      if (deptFilter !== 'ALL' && s.department !== deptFilter) return false;

      // Semester filter
      if (semesterFilter !== 'ALL' && (s.semester || 5).toString() !== semesterFilter) return false;

      // Search query
      const q = searchQuery.toLowerCase().trim();
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        (s.studentId && s.studentId.toLowerCase().includes(q)) ||
        s.email.toLowerCase().includes(q) ||
        (s.department && s.department.toLowerCase().includes(q)) ||
        (s.phone && s.phone.includes(q))
      );
    })
    .sort((a, b) => {
      let valA: string | number = '';
      let valB: string | number = '';

      if (sortField === 'name') {
        valA = a.name.toLowerCase();
        valB = b.name.toLowerCase();
      } else if (sortField === 'studentId') {
        valA = (a.studentId || '').toLowerCase();
        valB = (b.studentId || '').toLowerCase();
      } else if (sortField === 'enrolledDate') {
        valA = a.enrolledDate;
        valB = b.enrolledDate;
      } else if (sortField === 'semester') {
        valA = a.semester || 5;
        valB = b.semester || 5;
      }

      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

  // Export to CSV / Excel-compatible format
  const exportToCSV = (onlyFiltered: boolean = false) => {
    const recordsToExport = onlyFiltered ? filteredStudents : students.filter(s => s.role === 'STUDENT');
    if (recordsToExport.length === 0) {
      alert('No student records available to export.');
      return;
    }

    const headers = [
      'Student Roll ID',
      'Full Name',
      'Institutional Email',
      'Department',
      'Semester',
      'Roll Number',
      'Registration Status',
      'Contact Phone',
      'Enrolled Date',
      'Permanent Address',
    ];

    const rows = recordsToExport.map(s => [
      `"${s.studentId || ''}"`,
      `"${s.name.replace(/"/g, '""')}"`,
      `"${s.email}"`,
      `"${s.department}"`,
      `"${s.semester || 5}"`,
      `"${s.rollNo || ''}"`,
      `"${s.status}"`,
      `"${s.phone || ''}"`,
      `"${s.enrolledDate}"`,
      `"${(s.address || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStr = new Date().toISOString().split('T')[0];
    link.href = url;
    link.setAttribute('download', `BMCE_Students_${onlyFiltered ? 'Filtered' : 'All'}_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setActionFeedback(`Exported ${recordsToExport.length} student records to CSV.`);
    setTimeout(() => setActionFeedback(null), 4000);
  };

  // 1. Approve Student Registration
  const handleApproveRegistration = async (student: User) => {
    setIsProcessingAction(true);
    try {
      await firestoreService.updateStudentStatus(student.id, 'ACTIVE', {
        performedBy: 'Admin (Academic Cell)',
      });
      // Optimistic local update
      setStudents(prev =>
        prev.map(s => (s.id === student.id ? { ...s, status: 'ACTIVE' as StudentStatus } : s))
      );
      setActionFeedback(`✓ Approved ${student.name} (${student.studentId}). Account status changed to ACTIVE. Official activation email dispatched!`);
      await fetchEmailLogs();
      await fetchActionLogs();
      setTimeout(() => setActionFeedback(null), 5000);
    } catch (err: any) {
      alert(`Error updating registration: ${err.message}`);
    } finally {
      setIsProcessingAction(false);
    }
  };

  // 2. Reject Student Registration
  const handleConfirmReject = async () => {
    if (!rejectingStudent) return;
    setIsProcessingAction(true);
    try {
      await firestoreService.updateStudentStatus(rejectingStudent.id, 'REJECTED', {
        rejectionReason: rejectReason,
        performedBy: 'Admin (Academic Cell)',
      });
      // Optimistic local update
      setStudents(prev =>
        prev.map(s =>
          s.id === rejectingStudent.id
            ? { ...s, status: 'REJECTED' as StudentStatus, rejectionReason: rejectReason }
            : s
        )
      );
      setActionFeedback(`Registration REJECTED for ${rejectingStudent.name}. Rejection notification email dispatched.`);
      setRejectingStudent(null);
      await fetchEmailLogs();
      await fetchActionLogs();
      setTimeout(() => setActionFeedback(null), 5000);
    } catch (err: any) {
      alert(`Error rejecting registration: ${err.message}`);
    } finally {
      setIsProcessingAction(false);
    }
  };

  // 3. Freeze Student Account (Restricts access, invalidates active sessions)
  const handleConfirmFreeze = async () => {
    if (!freezingStudent) return;
    setIsProcessingAction(true);
    try {
      const reasonText = freezeReason.trim() || 'Administrative restriction applied by Academic Cell';
      await firestoreService.updateStudentStatus(freezingStudent.id, 'FROZEN', {
        freezeReason: reasonText,
        performedBy: 'Admin (Academic Cell)',
      });

      // Optimistic local update
      setStudents(prev =>
        prev.map(s =>
          s.id === freezingStudent.id
            ? {
                ...s,
                status: 'FROZEN' as StudentStatus,
                freezeReason: reasonText,
                frozenAt: new Date().toISOString(),
                frozenBy: 'Admin (Academic Cell)',
              }
            : s
        )
      );

      setActionFeedback(`❄️ Account for ${freezingStudent.name} (${freezingStudent.studentId || freezingStudent.id}) has been FROZEN. Active student sessions are now invalidated.`);
      setFreezingStudent(null);
      await fetchActionLogs();
      setTimeout(() => setActionFeedback(null), 5000);
    } catch (err: any) {
      alert(`Error freezing student account: ${err.message}`);
    } finally {
      setIsProcessingAction(false);
    }
  };

  // 4. Unfreeze Student Account (Restores ACTIVE login privileges)
  const handleUnfreezeStudent = async (student: User) => {
    if (confirm(`Unfreeze and reactivate account for ${student.name} (${student.studentId || student.id})? This will restore student portal login privileges.`)) {
      setIsProcessingAction(true);
      try {
        await firestoreService.updateStudentStatus(student.id, 'ACTIVE', {
          unfreezeReason: 'Administrative clearance granted by Academic Cell',
          performedBy: 'Admin (Academic Cell)',
        });

        // Optimistic local update
        setStudents(prev =>
          prev.map(s =>
            s.id === student.id
              ? {
                  ...s,
                  status: 'ACTIVE' as StudentStatus,
                  freezeReason: undefined,
                  frozenAt: undefined,
                  frozenBy: undefined,
                }
              : s
          )
        );

        setActionFeedback(`✓ Account for ${student.name} (${student.studentId || student.id}) UNFROZEN and restored to ACTIVE status.`);
        await fetchActionLogs();
        setTimeout(() => setActionFeedback(null), 5000);
      } catch (err: any) {
        alert(`Error unfreezing student account: ${err.message}`);
      } finally {
        setIsProcessingAction(false);
      }
    }
  };

  // 5. Resolve Profile Edit Request
  const handleApproveRequest = async (req: ProfileEditRequest) => {
    try {
      await firestoreService.resolveProfileRequest(
        req.id,
        'APPROVED',
        'Verified and approved by Academic Cell administrator.',
        req.studentDbId,
        req.changes
      );
      setActionFeedback(`Profile change request approved. Updated student profile directly in database.`);
      setTimeout(() => setActionFeedback(null), 4000);
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  };

  const handleRejectRequest = async (req: ProfileEditRequest) => {
    const remarks = prompt('Enter rejection remarks:', 'Verification documents mismatch.');
    if (remarks !== null) {
      try {
        await firestoreService.resolveProfileRequest(req.id, 'REJECTED', remarks);
        setActionFeedback(`Profile change request rejected.`);
        setTimeout(() => setActionFeedback(null), 4000);
      } catch (err: any) {
        alert(`Error: ${err.message}`);
      }
    }
  };

  // 6. Delete Student
  const handleDeleteStudent = async (student: User) => {
    if (confirm(`Permanently remove student record for ${student.name} (${student.studentId || student.id}) from the database?`)) {
      setDeletingId(student.id);
      try {
        // Optimistic UI update: remove immediately from local state
        setStudents(prev => prev.filter(s => s.id !== student.id && s.studentId !== student.studentId));
        
        // 1. Delete from Cloud Firestore
        await firestoreService.deleteStudent(student.id);
        
        // 2. Delete from REST API
        try {
          await api.deleteStudent(student.id);
        } catch (apiErr) {
          console.warn('Backend delete sync note:', apiErr);
        }

        setActionFeedback(`Student record ${student.name} (${student.studentId}) was permanently removed from database.`);
        await fetchActionLogs();
        setTimeout(() => setActionFeedback(null), 4000);
      } catch (err: any) {
        // Restore if failed
        setStudents(propStudents);
        alert(`Failed to delete student: ${err.message}`);
      } finally {
        setDeletingId(null);
      }
    }
  };

  // 5. Add Student Directly
  const handleAddStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const newId = `usr_${Date.now()}`;
      const newStudent: User = {
        id: newId,
        name: newName,
        email: newEmail.trim().toLowerCase(),
        studentId: newStudentId.toUpperCase().trim(),
        department: newDept,
        semester: parseInt(newSem),
        phone: newPhone.trim(),
        address: newAddress.trim(),
        role: 'STUDENT',
        status: 'ACTIVE', // Direct enrollment by admin is active
        enrolledDate: new Date().toISOString().split('T')[0],
      };

      await firestoreService.saveUserProfile(newStudent);
      setActionFeedback(`Student ${newName} enrolled with immediate ACTIVE status.`);
      setShowAddModal(false);
      setNewName('');
      setNewStudentId('');
      setNewEmail('');
      setNewPhone('');
      setNewAddress('');
      setTimeout(() => setActionFeedback(null), 4000);
    } catch (err: any) {
      alert(`Failed to enroll student: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Admin command header */}
      <section className="glass-panel relative overflow-hidden rounded-xl p-5 shadow-2xl sm:p-6">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-outline">
              <span className="text-primary">Admin Console</span>
              <span>/</span>
              <span>Operations &amp; Uploads Hub</span>
              <span className="rounded border border-primary/20 bg-primary/10 px-1.5 py-0.5 text-primary">
                KTU 2024 Autonomous
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-headline-lg-mobile font-bold tracking-tight text-on-surface sm:text-headline-lg">
                BMCE NOVA · Admin Operations
              </h1>
              <span className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-outline">
                v4.9 Enterprise
              </span>
            </div>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-on-surface-variant">
              Centralized lifecycle control for student-faculty onboarding, credential verification,
              and academic repository assets.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-1.5 rounded-lg bg-primary-container px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-on-primary-container shadow-md shadow-cyan-500/20 transition hover:bg-primary"
            >
              <span className="material-symbols-outlined text-[16px]">person_add</span>
              <span>Register Student</span>
            </button>
            <button
              onClick={() => exportToCSV(false)}
              className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-on-surface-variant transition hover:bg-white/[0.08] hover:text-on-surface"
              title="Download full student directory in CSV/Excel format"
            >
              <span className="material-symbols-outlined text-[16px]">download</span>
              <span>Export CSV</span>
            </button>
            <button
              onClick={() => {
                fetchActionLogs();
                setActiveTab('AUDIT_LOGS');
              }}
              className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-on-surface-variant transition hover:bg-white/[0.08] hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-[16px]">receipt_long</span>
              <span>Audit Dump</span>
            </button>
          </div>
        </div>
      </section>

      {actionFeedback && (
        <div className="p-3 bg-purple-950/70 border border-purple-500/50 rounded-xl text-xs text-purple-200 flex items-center gap-2 animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{actionFeedback}</span>
        </div>
      )}

      {/* Admin real-time metrics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="glass-card glass-card-hover rounded-xl p-5">
          <div className="mb-3 flex items-start justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-outline">
              Total Registered
            </span>
            <span className="material-symbols-outlined text-[18px] text-primary">group</span>
          </div>
          <div className="font-mono text-3xl font-bold text-on-surface">
            {students.filter(s => s.role === 'STUDENT').length}
          </div>
          <div className="mt-1 font-mono text-[11px] text-tertiary">Students in database</div>
        </div>

        <div className="glass-card glass-card-hover rounded-xl p-5">
          <div className="mb-3 flex items-start justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-outline">
              Active Students
            </span>
            <span className="material-symbols-outlined text-[18px] text-tertiary">verified_user</span>
          </div>
          <div className="font-mono text-3xl font-bold text-on-surface">{activeStudents.length}</div>
          <div className="mt-1 font-mono text-[11px] text-tertiary">Authorized login</div>
        </div>

        <div className="glass-card glass-card-hover rounded-xl p-5">
          <div className="mb-3 flex items-start justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-outline">
              Pending Approvals
            </span>
            <span className="material-symbols-outlined text-[18px] text-amber-300">pending_actions</span>
          </div>
          <div className="font-mono text-3xl font-bold text-amber-300">{pendingStudents.length}</div>
          <div className="mt-1 font-mono text-[11px] text-amber-300/80">Immediate action req.</div>
        </div>

        <div className="glass-card glass-card-hover rounded-xl p-5">
          <div className="mb-3 flex items-start justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-outline">
              Emails Dispatched
            </span>
            <span className="material-symbols-outlined text-[18px] text-secondary">mail</span>
          </div>
          <div className="font-mono text-3xl font-bold text-on-surface">{emailLogs.length}</div>
          <div className="mt-1 font-mono text-[11px] text-on-surface-variant">Audit trail active</div>
        </div>
      </section>

      {/* Navigation tabs */}
      <div className="glass-panel rounded-xl p-1.5">
        <div className="flex gap-1 overflow-x-auto">
          {(
            [
              { id: 'APPROVALS', label: 'Approvals', icon: 'verified_user', count: pendingStudents.length },
              {
                id: 'STUDENTS',
                label: 'Students Directory',
                icon: 'group',
                count: students.filter(s => s.role === 'STUDENT').length,
              },
              {
                id: 'REQUESTS',
                label: 'Profile Requests',
                icon: 'edit_document',
                count: pendingRequests.length,
              },
              { id: 'EMAIL_LOGS', label: 'Email Logs', icon: 'mail', count: emailLogs.length },
              { id: 'AUDIT_LOGS', label: 'Audit Logs', icon: 'receipt_long', count: actionLogs.length },
            ] as const
          ).map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id === 'EMAIL_LOGS') fetchEmailLogs();
                  if (tab.id === 'AUDIT_LOGS') fetchActionLogs();
                }}
                className={`flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-primary-container text-on-primary-container shadow-sm'
                    : 'text-on-surface-variant hover:bg-white/[0.04] hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">{tab.icon}</span>
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                    isActive ? 'bg-surface/25 text-on-primary-container' : 'bg-white/[0.06] text-outline'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: PENDING REGISTRATION APPROVAL QUEUE */}
      {activeTab === 'APPROVALS' && (
        <div className="glass-panel rounded-xl p-4 sm:p-6 shadow-2xl space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
            <div>
              <h2 className="text-sm font-bold text-on-surface">Student Registration Approval Queue</h2>
              <p className="text-xs text-on-surface-variant">
                All newly registered accounts default to PENDING status until administrator approves them. Approving triggers an automated activation email to the student.
              </p>
            </div>
            <span className="text-xs font-mono text-amber-400 font-bold">
              {pendingStudents.length} Awaiting Verification
            </span>
          </div>

          {pendingStudents.length === 0 ? (
            <div className="text-center py-12 text-on-surface-variant text-xs space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
              <p className="font-semibold text-on-surface text-sm">No Pending Student Approvals</p>
              <p className="text-outline">All registered student applications have been processed and notified.</p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.05]">
              {pendingStudents.map(student => (
                <div
                  key={student.id}
                  className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-on-surface text-sm">{student.name}</span>
                      <span className="font-mono text-primary bg-primary/10 px-2 py-0.5 rounded border border-primary/25">
                        {student.studentId}
                      </span>
                      <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] px-2 py-0.5 rounded font-bold uppercase">
                        PENDING APPROVAL
                      </span>
                    </div>
                    <div className="text-on-surface-variant">
                      <span>{student.department} • Semester {student.semester || 5}</span>
                      <span className="mx-2">•</span>
                      <span className="text-on-surface-variant font-mono">{student.email}</span>
                      {student.phone && <span className="ml-2">• {student.phone}</span>}
                    </div>
                    <div className="text-[10px] text-outline">
                      Applied: {student.enrolledDate} • Address: {student.address || 'Sasthamcotta Campus'}
                    </div>
                  </div>

                  {/* Real Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => setInspectStudent(student)}
                      className="px-3 py-1.5 bg-surface-container-high hover:bg-white/[0.08] text-on-surface-variant rounded-lg flex items-center gap-1 transition text-xs"
                      title="View full student record"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Details</span>
                    </button>

                    <button
                      disabled={isProcessingAction}
                      onClick={() => handleApproveRegistration(student)}
                      className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-surface font-bold rounded-lg flex items-center gap-1.5 transition text-xs shadow-sm disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve & Send Activation Email</span>
                    </button>

                    <button
                      disabled={isProcessingAction}
                      onClick={() => setRejectingStudent(student)}
                      className="px-3.5 py-1.5 bg-rose-950/60 hover:bg-rose-900 text-rose-300 border border-rose-800 rounded-lg flex items-center gap-1.5 transition text-xs disabled:opacity-50"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ADVANCED STUDENT DIRECTORY (SEARCH, MULTI-FILTER, SORT, CSV EXPORT) */}
      {activeTab === 'STUDENTS' && (
        <div className="glass-panel rounded-xl p-4 sm:p-6 shadow-2xl space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-white/[0.06]">
            <div>
              <h2 className="text-sm font-bold text-on-surface">Institutional Student Management Directory</h2>
              <p className="text-xs text-on-surface-variant">
                Filter by department, status, semester, sort fields, and export current view to CSV/Excel.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => exportToCSV(true)}
                className="px-3 py-1.5 bg-primary/10 hover:bg-primary/15 text-primary border border-primary/25 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
                title="Download only the currently filtered students to CSV"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-primary" />
                <span>Export Filtered ({filteredStudents.length})</span>
              </button>
            </div>
          </div>

          {/* Search & Multi-Field Filter Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
            {/* Search Input */}
            <div className="relative lg:col-span-2">
              <Search className="w-3.5 h-3.5 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search by name, Roll ID, email, dept..."
                className="w-full bg-surface-dim border border-white/10 rounded-xl pl-8 pr-3 py-2 text-on-surface placeholder-outline/60 focus:outline-none focus:border-cyan-400 text-xs"
              />
            </div>

            {/* Department Filter */}
            <div>
              <select
                value={deptFilter}
                onChange={e => setDeptFilter(e.target.value)}
                className="w-full bg-surface-dim border border-white/10 rounded-xl px-3 py-2 text-on-surface focus:outline-none focus:border-cyan-400 text-xs"
              >
                <option value="ALL">All Departments</option>
                <option value="Computer Science and Engineering">Computer Science (CSE)</option>
                <option value="Electronics and Communication Engineering">Electronics (ECE)</option>
                <option value="Mechanical Engineering">Mechanical (ME)</option>
                <option value="Civil Engineering">Civil (CE)</option>
              </select>
            </div>

            {/* Status Filter */}
            <div>
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="w-full bg-surface-dim border border-white/10 rounded-xl px-3 py-2 text-on-surface focus:outline-none focus:border-cyan-400 text-xs"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">ACTIVE (Approved)</option>
                <option value="PENDING">PENDING (Review)</option>
                <option value="FROZEN">FROZEN (Restricted)</option>
                <option value="REJECTED">REJECTED</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
            </div>

            {/* Semester Filter */}
            <div>
              <select
                value={semesterFilter}
                onChange={e => setSemesterFilter(e.target.value)}
                className="w-full bg-surface-dim border border-white/10 rounded-xl px-3 py-2 text-on-surface focus:outline-none focus:border-cyan-400 text-xs"
              >
                <option value="ALL">All Semesters</option>
                <option value="1">Semester 1</option>
                <option value="2">Semester 2</option>
                <option value="3">Semester 3</option>
                <option value="4">Semester 4</option>
                <option value="5">Semester 5 (Current)</option>
                <option value="6">Semester 6</option>
                <option value="7">Semester 7</option>
                <option value="8">Semester 8</option>
              </select>
            </div>
          </div>

          {/* Directory Table */}
          <div className="overflow-x-auto rounded-xl border border-white/[0.06]">
            <table className="w-full text-left border-collapse text-xs min-w-[700px]">
              <thead>
                <tr className="bg-surface-container-lowest/80 border-b border-white/[0.06] text-on-surface-variant uppercase font-mono text-[10px]">
                  <th
                    className="py-3 px-3 cursor-pointer hover:text-on-surface"
                    onClick={() => {
                      if (sortField === 'name') setSortDirection(d => (d === 'asc' ? 'desc' : 'asc'));
                      else { setSortField('name'); setSortDirection('asc'); }
                    }}
                  >
                    <div className="flex items-center gap-1">
                      <span>Student Name</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                  <th
                    className="py-3 px-3 cursor-pointer hover:text-on-surface"
                    onClick={() => {
                      if (sortField === 'studentId') setSortDirection(d => (d === 'asc' ? 'desc' : 'asc'));
                      else { setSortField('studentId'); setSortDirection('asc'); }
                    }}
                  >
                    <div className="flex items-center gap-1">
                      <span>Roll ID</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                  <th className="py-3 px-3">Department</th>
                  <th
                    className="py-3 px-3 cursor-pointer hover:text-on-surface"
                    onClick={() => {
                      if (sortField === 'semester') setSortDirection(d => (d === 'asc' ? 'desc' : 'asc'));
                      else { setSortField('semester'); setSortDirection('asc'); }
                    }}
                  >
                    <div className="flex items-center gap-1">
                      <span>Sem</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                  <th className="py-3 px-3">Email Address</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]/60 bg-surface-dim/20">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-8 text-outline">
                      No student records match the selected filters.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map(s => (
                    <tr key={s.id} className="hover:bg-surface-dim/60 transition">
                      <td className="py-3 px-3 font-semibold text-on-surface">
                        <div className="flex items-center gap-2">
                          <span>{s.name}</span>
                          {s.role !== 'STUDENT' && (
                            <span className="text-[9px] bg-purple-950 text-purple-300 px-1 py-0.2 rounded font-mono">
                              {s.role}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-primary font-semibold">
                        {s.studentId || s.facultyId || 'ADM-01'}
                      </td>
                      <td className="py-3 px-3 text-on-surface-variant truncate max-w-[180px]">
                        {s.department}
                      </td>
                      <td className="py-3 px-3 text-on-surface-variant font-mono">
                        S{s.semester || 5}
                      </td>
                      <td className="py-3 px-3 text-on-surface-variant font-mono text-[11px]">
                        {s.email}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase inline-flex items-center gap-1 ${
                            s.status === 'ACTIVE'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : s.status === 'PENDING'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : s.status === 'FROZEN'
                              ? 'bg-primary/15 text-primary border border-primary/30 font-mono'
                              : s.status === 'REJECTED'
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              : 'bg-surface-container-high text-on-surface-variant'
                          }`}
                        >
                          {s.status === 'FROZEN' && <Snowflake className="w-3 h-3 text-primary" />}
                          <span>{s.status}</span>
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setInspectStudent(s)}
                            className="p-1.5 text-on-surface-variant hover:text-primary rounded hover:bg-surface-container-high transition"
                            title="View student profile details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {s.status === 'PENDING' && (
                            <button
                              onClick={() => handleApproveRegistration(s)}
                              className="p-1.5 text-emerald-400 hover:text-emerald-300 rounded hover:bg-emerald-950 transition"
                              title="Approve student"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {s.role === 'STUDENT' && s.status === 'ACTIVE' && (
                            <button
                              type="button"
                              onClick={() => {
                                setFreezeReason('Suspicious login activity / unverified KTU registration details');
                                setFreezingStudent(s);
                              }}
                              className="p-1.5 text-primary hover:text-primary hover:bg-primary/10 rounded transition cursor-pointer"
                              title="Freeze Account (Restricts login & terminates active sessions)"
                              aria-label={`Freeze ${s.name}`}
                            >
                              <Snowflake className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {s.role === 'STUDENT' && s.status === 'FROZEN' && (
                            <button
                              type="button"
                              onClick={() => handleUnfreezeStudent(s)}
                              className="p-1.5 text-emerald-400 hover:text-emerald-200 hover:bg-emerald-950/60 rounded transition cursor-pointer"
                              title="Unfreeze Account (Restores active login privileges)"
                              aria-label={`Unfreeze ${s.name}`}
                            >
                              <Unlock className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {s.role === 'STUDENT' && (
                            <button
                              type="button"
                              disabled={deletingId === s.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteStudent(s);
                              }}
                              className={`p-1.5 rounded transition cursor-pointer ${
                                deletingId === s.id
                                  ? 'text-outline-variant bg-surface-dim cursor-wait'
                                  : 'text-outline hover:text-rose-400 hover:bg-rose-950/40 active:scale-95'
                              }`}
                              title={`Delete ${s.name} from database`}
                              aria-label={`Delete ${s.name}`}
                            >
                              {deletingId === s.id ? (
                                <RefreshCw className="w-3.5 h-3.5 animate-spin text-rose-400" />
                              ) : (
                                <Trash2 className="w-3.5 h-3.5 pointer-events-none" />
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: PROFILE EDIT REQUESTS */}
      {activeTab === 'REQUESTS' && (
        <div className="glass-panel rounded-xl p-4 sm:p-6 shadow-2xl space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
            <div>
              <h2 className="text-sm font-bold text-on-surface">Student Profile Edit Verification</h2>
              <p className="text-xs text-on-surface-variant">
                Guarantees institutional data integrity: contact and address changes are committed only upon admin approval.
              </p>
            </div>
            <span className="text-xs font-mono text-primary font-bold">
              {pendingRequests.length} Pending Actions
            </span>
          </div>

          {requests.length === 0 ? (
            <div className="text-center py-12 text-on-surface-variant text-xs">
              No profile modification requests in queue.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.05]">
              {requests.map(req => (
                <div
                  key={req.id}
                  className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-on-surface text-sm">{req.studentName}</span>
                      <span className="font-mono text-primary bg-primary/10 px-1.5 py-0.5 rounded border border-primary/25">
                        {req.studentId}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                          req.status === 'APPROVED'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : req.status === 'PENDING'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                        }`}
                      >
                        {req.status}
                      </span>
                      <span className="text-[10px] text-outline">
                        Submitted: {new Date(req.requestedAt).toLocaleString()}
                      </span>
                    </div>

                    <div className="bg-surface-dim/60 p-2.5 rounded-lg border border-white/[0.06] text-on-surface-variant space-y-1">
                      <div className="font-semibold text-on-surface-variant text-[10px] uppercase">
                        Requested Modifications:
                      </div>
                      {req.changes?.phone && (
                        <div>
                          New Phone: <span className="font-mono text-primary font-bold">{req.changes.phone}</span>
                        </div>
                      )}
                      {req.changes?.address && (
                        <div>
                          New Address: <span className="text-on-surface">{req.changes.address}</span>
                        </div>
                      )}
                      {req.reason && (
                        <div className="text-on-surface-variant italic text-[11px]">
                          Note from Student: "{req.reason}"
                        </div>
                      )}
                    </div>
                  </div>

                  {req.status === 'PENDING' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleApproveRequest(req)}
                        className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-surface font-bold rounded-lg flex items-center gap-1.5 transition text-xs shadow-sm"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve & Commit</span>
                      </button>
                      <button
                        onClick={() => handleRejectRequest(req)}
                        className="px-3.5 py-1.5 bg-rose-950/60 hover:bg-rose-900 text-rose-300 border border-rose-800 rounded-lg flex items-center gap-1.5 transition text-xs"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: EMAIL DELIVERY LOGS & LIVE TEMPLATE PREVIEW */}
      {activeTab === 'EMAIL_LOGS' && (
        <div className="glass-panel rounded-xl p-4 sm:p-6 shadow-2xl space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
            <div>
              <h2 className="text-sm font-bold text-on-surface">Institutional Email Delivery Logs</h2>
              <p className="text-xs text-on-surface-variant">
                Live audit trail of all automated student emails: registration confirmation, account approval, and rejection notices. Click any email to preview HTML render.
              </p>
            </div>
            <button
              onClick={fetchEmailLogs}
              className="px-3 py-1.5 bg-surface-container-high hover:bg-white/[0.08] text-on-surface-variant rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? 'animate-spin' : ''}`} />
              <span>Refresh Logs</span>
            </button>
          </div>

          {emailLogs.length === 0 ? (
            <div className="text-center py-12 text-on-surface-variant text-xs">
              <Mail className="w-8 h-8 text-outline-variant mx-auto mb-2" />
              No emails dispatched yet. As students register or get approved, delivery logs appear here in real-time.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.05]">
              {emailLogs.map(log => (
                <div
                  key={log.id}
                  className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-on-surface">{log.subject}</span>
                      <span
                        className={`text-[9px] px-2 py-0.2 rounded font-bold uppercase ${
                          log.type === 'REGISTRATION_CONFIRMATION'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : log.type === 'ACCOUNT_APPROVED'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        }`}
                      >
                        {log.type.replace('_', ' ')}
                      </span>
                      <span className="text-[10px] text-emerald-400 bg-emerald-950/60 border border-emerald-800/50 px-1.5 py-0.2 rounded font-mono">
                        {log.status}
                      </span>
                    </div>

                    <div className="text-on-surface-variant flex items-center gap-3 text-[11px]">
                      <span>To: <strong className="text-on-surface">{log.recipientName}</strong> &lt;{log.recipientEmail}&gt;</span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-outline">
                        <Clock className="w-3 h-3" />
                        {new Date(log.sentAt).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0">
                    <button
                      onClick={() => setSelectedEmailPreview(log)}
                      className="px-3 py-1.5 bg-primary/10 hover:bg-primary/15 text-primary border border-primary/25/50 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview Rendered Email</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: ADMINISTRATOR ACTION AUDIT HISTORY */}
      {activeTab === 'AUDIT_LOGS' && (
        <div className="glass-panel rounded-xl p-4 sm:p-6 shadow-2xl space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-2 border-b border-white/[0.06]">
            <div>
              <h2 className="text-sm font-bold text-on-surface flex items-center gap-2">
                <History className="w-4 h-4 text-purple-400" />
                <span>Administrator Action Audit History</span>
              </h2>
              <p className="text-xs text-on-surface-variant">
                Institutional accountability record: logs every registration approval, rejection, account freeze, reactivation, and student deletion.
              </p>
            </div>
            <button
              onClick={fetchActionLogs}
              className="px-3 py-1.5 bg-surface-container-high hover:bg-white/[0.08] text-on-surface-variant rounded-lg text-xs font-semibold flex items-center gap-1.5 transition self-start md:self-auto cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingActionLogs ? 'animate-spin' : ''}`} />
              <span>Refresh Audit Trail</span>
            </button>
          </div>

          {actionLogs.length === 0 ? (
            <div className="text-center py-12 text-on-surface-variant text-xs">
              No administrative actions recorded in audit log yet.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-white/[0.06]">
              <table className="w-full text-left border-collapse text-xs min-w-[700px]">
                <thead>
                  <tr className="bg-surface-container-lowest/80 border-b border-white/[0.06] text-on-surface-variant uppercase font-mono text-[10px]">
                    <th className="py-3 px-3">Timestamp</th>
                    <th className="py-3 px-3">Action</th>
                    <th className="py-3 px-3">Student Name</th>
                    <th className="py-3 px-3">Roll ID</th>
                    <th className="py-3 px-3">Reason / Remarks</th>
                    <th className="py-3 px-3">Performed By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]/60 bg-surface-dim/20">
                  {actionLogs.map(log => (
                    <tr key={log.id} className="hover:bg-surface-dim/50 transition">
                      <td className="py-3 px-3 font-mono text-on-surface-variant text-[11px] whitespace-nowrap">
                        {new Date(log.performedAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase inline-flex items-center gap-1 ${
                            log.action === 'FREEZE'
                              ? 'bg-primary/15 text-primary border border-primary/30'
                              : log.action === 'UNFREEZE'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : log.action === 'APPROVE'
                              ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                              : log.action === 'REJECT'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                          }`}
                        >
                          {log.action === 'FREEZE' && <Snowflake className="w-3 h-3" />}
                          {log.action === 'UNFREEZE' && <Unlock className="w-3 h-3" />}
                          {log.action === 'DELETE' && <Trash2 className="w-3 h-3" />}
                          <span>{log.action}</span>
                        </span>
                      </td>
                      <td className="py-3 px-3 font-semibold text-on-surface">
                        {log.studentName}
                      </td>
                      <td className="py-3 px-3 font-mono text-primary">
                        {log.studentId}
                      </td>
                      <td className="py-3 px-3 text-on-surface-variant max-w-xs break-words">
                        {log.reason || '—'}
                      </td>
                      <td className="py-3 px-3 text-on-surface-variant font-mono text-[11px]">
                        {log.performedBy || 'Admin'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* STUDENT DETAILS INSPECTION MODAL */}
      {inspectStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-surface-container-low border border-primary/30 rounded-xl max-w-lg w-full p-6 shadow-2xl text-on-surface space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
              <div>
                <h3 className="text-base font-bold text-on-surface">{inspectStudent.name}</h3>
                <span className="font-mono text-primary text-xs font-bold">{inspectStudent.studentId || 'N/A'}</span>
              </div>
              <button onClick={() => setInspectStudent(null)} className="text-on-surface-variant hover:text-on-surface">✕</button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2 bg-surface-dim/60 p-3 rounded-xl border border-white/[0.06]">
                <div>
                  <span className="text-outline text-[10px] uppercase block">Institutional Email</span>
                  <span className="font-mono text-on-surface">{inspectStudent.email}</span>
                </div>
                <div>
                  <span className="text-outline text-[10px] uppercase block">Registration Status</span>
                  <span className="font-bold text-emerald-400">{inspectStudent.status}</span>
                </div>
                <div>
                  <span className="text-outline text-[10px] uppercase block">Department</span>
                  <span className="text-on-surface">{inspectStudent.department}</span>
                </div>
                <div>
                  <span className="text-outline text-[10px] uppercase block">Semester / Class</span>
                  <span className="text-on-surface">Semester {inspectStudent.semester || 5}</span>
                </div>
                <div>
                  <span className="text-outline text-[10px] uppercase block">Phone</span>
                  <span className="text-on-surface">{inspectStudent.phone || 'Not provided'}</span>
                </div>
                <div>
                  <span className="text-outline text-[10px] uppercase block">Enrolled Date</span>
                  <span className="text-on-surface">{inspectStudent.enrolledDate}</span>
                </div>
              </div>

              {inspectStudent.address && (
                <div className="bg-surface-dim/60 p-3 rounded-xl border border-white/[0.06]">
                  <span className="text-outline text-[10px] uppercase block">Permanent Address</span>
                  <p className="text-on-surface-variant mt-0.5">{inspectStudent.address}</p>
                </div>
              )}

              {inspectStudent.status === 'FROZEN' && (
                <div className="bg-primary/10/40 p-3 rounded-xl border border-primary/25/50 text-primary space-y-1">
                  <span className="text-primary text-[10px] uppercase block font-bold flex items-center gap-1.5">
                    <Snowflake className="w-3.5 h-3.5" /> Account Restricted / Frozen
                  </span>
                  <p className="text-xs text-on-surface mt-1">
                    Administrative Reason: <strong>{inspectStudent.freezeReason || 'Administrative hold applied'}</strong>
                  </p>
                  {inspectStudent.frozenAt && (
                    <p className="text-[10px] text-on-surface-variant">
                      Enacted: {new Date(inspectStudent.frozenAt).toLocaleString()}
                    </p>
                  )}
                  {inspectStudent.frozenBy && (
                    <p className="text-[10px] text-on-surface-variant">
                      Restricted By: {inspectStudent.frozenBy}
                    </p>
                  )}
                </div>
              )}

              {inspectStudent.rejectionReason && (
                <div className="bg-rose-950/40 p-3 rounded-xl border border-rose-800/50 text-rose-300">
                  <span className="text-rose-400 text-[10px] uppercase block font-bold">Rejection Remarks</span>
                  <p className="mt-0.5">{inspectStudent.rejectionReason}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setInspectStudent(null)}
                className="px-4 py-2 bg-surface-container-high hover:bg-white/[0.08] text-on-surface rounded-xl text-xs font-semibold transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FREEZE ACCOUNT MODAL */}
      {freezingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-surface-container-low border border-primary/30 rounded-xl max-w-md w-full p-6 shadow-2xl text-on-surface space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
              <h3 className="text-base font-bold text-primary flex items-center gap-2">
                <Snowflake className="w-5 h-5 text-primary" />
                <span>Freeze Student Account</span>
              </h3>
              <button onClick={() => setFreezingStudent(null)} className="text-on-surface-variant hover:text-on-surface">✕</button>
            </div>

            <p className="text-xs text-on-surface-variant">
              Restricting portal access for <strong>{freezingStudent.name}</strong> ({freezingStudent.studentId || freezingStudent.id}).
              Any active sessions will be invalidated immediately in real-time, and student login will be blocked.
            </p>

            <div>
              <label className="block text-on-surface-variant mb-1 font-semibold text-xs">
                Reason for Account Restriction (Mandatory) *
              </label>
              <textarea
                rows={3}
                value={freezeReason}
                onChange={e => setFreezeReason(e.target.value)}
                placeholder="e.g. Suspicious login activity, pending KTU verification, disciplinary hold"
                className="w-full bg-surface-dim border border-white/10 rounded-xl p-3 text-xs text-on-surface focus:outline-none focus:border-cyan-400"
              />
              <p className="text-[10px] text-outline mt-1">
                This reason will be logged in the administrative audit history and displayed on the student's restricted notice screen.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setFreezingStudent(null)}
                className="px-4 py-2 bg-surface-container-high text-on-surface-variant rounded-xl text-xs hover:bg-white/[0.08] transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={isProcessingAction || !freezeReason.trim()}
                onClick={handleConfirmFreeze}
                className="px-4 py-2 bg-primary-container hover:bg-primary text-on-primary-container font-bold rounded-xl text-xs transition disabled:opacity-50 cursor-pointer"
              >
                {isProcessingAction ? 'Freezing Account...' : 'Confirm Freeze'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REJECTION REASON MODAL */}
      {rejectingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-surface-container-low border border-rose-500/40 rounded-xl max-w-md w-full p-6 shadow-2xl text-on-surface space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
              <h3 className="text-base font-bold text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-rose-400" />
                <span>Reject Registration</span>
              </h3>
              <button onClick={() => setRejectingStudent(null)} className="text-on-surface-variant hover:text-on-surface">✕</button>
            </div>

            <p className="text-xs text-on-surface-variant">
              Rejecting application for <strong>{rejectingStudent.name}</strong> ({rejectingStudent.studentId}). An official rejection notification email will be dispatched to <code>{rejectingStudent.email}</code>.
            </p>

            <div>
              <label className="block text-on-surface-variant mb-1 font-semibold text-xs">
                Administrator Remarks / Rejection Reason:
              </label>
              <textarea
                rows={3}
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                className="w-full bg-surface-dim border border-white/10 rounded-xl p-3 text-xs text-on-surface focus:outline-none focus:border-rose-400"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setRejectingStudent(null)}
                className="px-4 py-2 bg-surface-container-high text-on-surface-variant rounded-xl text-xs"
              >
                Cancel
              </button>
              <button
                disabled={isProcessingAction}
                onClick={handleConfirmReject}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-on-surface font-bold rounded-xl text-xs transition"
              >
                {isProcessingAction ? 'Dispatching Notice...' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RENDERED EMAIL PREVIEW MODAL */}
      {selectedEmailPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-surface-container-low border border-primary/30 rounded-xl max-w-2xl w-full p-6 shadow-2xl text-on-surface space-y-4 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
              <div>
                <h3 className="text-sm font-bold text-on-surface flex items-center gap-2">
                  <Mail className="w-4 h-4 text-primary" />
                  <span>Email Dispatch Audit Preview</span>
                </h3>
                <span className="text-xs text-on-surface-variant">Recipient: {selectedEmailPreview.recipientEmail}</span>
              </div>
              <button onClick={() => setSelectedEmailPreview(null)} className="text-on-surface-variant hover:text-on-surface">✕</button>
            </div>

            <div className="flex-1 overflow-y-auto rounded-xl border border-white/[0.06] bg-black/40 p-4">
              {selectedEmailPreview.previewHtml ? (
                <div
                  className="bg-transparent"
                  dangerouslySetInnerHTML={{ __html: selectedEmailPreview.previewHtml }}
                />
              ) : (
                <p className="text-xs text-on-surface-variant">No HTML preview stored for this entry.</p>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedEmailPreview(null)}
                className="px-4 py-2 bg-surface-container-high hover:bg-white/[0.08] text-on-surface rounded-xl text-xs font-semibold"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DIRECT ENROLLMENT MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-surface-container-low border border-purple-500/40 rounded-xl max-w-lg w-full p-6 shadow-2xl text-on-surface space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
              <h3 className="text-base font-bold text-on-surface">Enroll Student Directly (Admin Override)</h3>
              <button onClick={() => setShowAddModal(false)} className="text-on-surface-variant hover:text-on-surface">✕</button>
            </div>

            <form onSubmit={handleAddStudentSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-on-surface-variant mb-1 font-semibold">Student Name *</label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={e => setNewName(e.target.value)}
                    className="w-full bg-surface-dim border border-white/10 rounded-lg px-3 py-2 text-on-surface"
                  />
                </div>
                <div>
                  <label className="block text-on-surface-variant mb-1 font-semibold">Student Roll ID *</label>
                  <input
                    type="text"
                    required
                    placeholder="BMC24CS096"
                    value={newStudentId}
                    onChange={e => setNewStudentId(e.target.value)}
                    className="w-full bg-surface-dim border border-white/10 rounded-lg px-3 py-2 text-on-surface font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-on-surface-variant mb-1 font-semibold">College Email *</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={e => setNewEmail(e.target.value)}
                  className="w-full bg-surface-dim border border-white/10 rounded-lg px-3 py-2 text-on-surface"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-on-surface-variant mb-1 font-semibold">Department</label>
                  <select
                    value={newDept}
                    onChange={e => setNewDept(e.target.value)}
                    className="w-full bg-surface-dim border border-white/10 rounded-lg px-3 py-2 text-on-surface"
                  >
                    <option value="Computer Science and Engineering">Computer Science & Engineering</option>
                    <option value="Electronics and Communication Engineering">Electronics & Communication</option>
                    <option value="Mechanical Engineering">Mechanical Engineering</option>
                    <option value="Civil Engineering">Civil Engineering</option>
                  </select>
                </div>
                <div>
                  <label className="block text-on-surface-variant mb-1 font-semibold">Current Semester</label>
                  <select
                    value={newSem}
                    onChange={e => setNewSem(e.target.value)}
                    className="w-full bg-surface-dim border border-white/10 rounded-lg px-3 py-2 text-on-surface"
                  >
                    <option value="5">Semester 5 (Current B.Tech)</option>
                    <option value="1">Semester 1</option>
                    <option value="2">Semester 2</option>
                    <option value="3">Semester 3</option>
                    <option value="4">Semester 4</option>
                    <option value="6">Semester 6</option>
                    <option value="7">Semester 7</option>
                    <option value="8">Semester 8</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-on-surface-variant mb-1 font-semibold">Phone</label>
                  <input
                    type="tel"
                    value={newPhone}
                    onChange={e => setNewPhone(e.target.value)}
                    className="w-full bg-surface-dim border border-white/10 rounded-lg px-3 py-2 text-on-surface"
                  />
                </div>
                <div>
                  <label className="block text-on-surface-variant mb-1 font-semibold">Address</label>
                  <input
                    type="text"
                    value={newAddress}
                    onChange={e => setNewAddress(e.target.value)}
                    className="w-full bg-surface-dim border border-white/10 rounded-lg px-3 py-2 text-on-surface"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-surface-container-high text-on-surface-variant rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-on-surface font-bold rounded-lg transition"
                >
                  {isSubmitting ? 'Enrolling...' : 'Commit to Database'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
