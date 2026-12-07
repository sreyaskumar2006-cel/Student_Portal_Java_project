"use client";

import React, { useState, useEffect, Fragment } from 'react';
import { useAuth } from '../../context/AuthContext';

interface Student {
  id: string;
  name: string;
  email: string;
  studentId: string;
  department: string;
  semester: number;
  rollNo: number;
  status: 'ACTIVE' | 'FROZEN' | 'GRADUATED';
  phone: string;
}

interface StudentsDirectoryProps {
  onRefresh?: () => void;
}

export const AdminStudentsDirectory: React.FC<StudentsDirectoryProps> = ({
  onRefresh,
}) => {
  const { isAdmin, userProfile } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'ACTIVE' | 'FROZEN' | 'GRADUATED'>('ALL');
  const [filterDepartment, setFilterDepartment] = useState<string>('ALL');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10 });
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkAction, setBulkAction] = useState<'FREEZE' | 'DELETE' | 'APPROVE'>('FREEZE');

  useEffect(() => {
    loadStudents();
  }, []);

  const loadStudents = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/students', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (data.success) {
        setStudents(data.students || []);
      }
    } catch (err) {
      console.error('Failed to load students:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredStudents = students.filter((student) => {
    const matchesSearch =
      student.name.toLowerCase().includes(search.toLowerCase()) ||
      student.studentId.toLowerCase().includes(search.toLowerCase()) ||
      student.email.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = filterStatus === 'ALL' || student.status === filterStatus;
    const matchesDepartment =
      filterDepartment === 'ALL' || student.department === filterDepartment;
    return matchesSearch && matchesStatus && matchesDepartment;
  });

  const totalPages = Math.ceil(filteredStudents.length / pagination.pageSize);
  const startIndex = (pagination.page - 1) * pagination.pageSize;
  const pageStudents = filteredStudents.slice(startIndex, startIndex + pagination.pageSize);

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(new Set(pageStudents.map((s) => s.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleToggleSelect = (studentId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(studentId)) next.delete(studentId);
      else next.add(studentId);
      return next;
    });
  };

  const handleBulkAction = async () => {
    if (selectedIds.size === 0) {
      alert('Select students first');
      return;
    }

    setShowBulkModal(false);

    const idsArray = Array.from(selectedIds);
    alert(`Processing ${idsArray.length} students...`);

    try {
      const res = await fetch('/api/students/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: bulkAction,
          studentIds: idsArray,
        }),
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message || 'Operation completed');
        loadStudents();
        setSelectedIds(new Set());
      } else {
        alert(data.message || 'Operation failed');
      }
    } catch (err) {
      alert('Network error');
    }
  };

  const handleViewStudent = (studentId: string) => {
    alert(`Viewing student profile: ${studentId}`);
  };

  return (
    <div className="p-4">
      <h2 className="font-bold text-lg text-on-surface mb-4">
        Students Directory
      </h2>

      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <input
          type="text"
          placeholder="Search by name, email, or student ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 rounded-lg border border-white/[0.06] bg-surface-container-high px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
          disabled={!isAdmin}
        />
        <select
          value={filterStatus}
          onChange={(e) =>
            setFilterStatus(e.target as unknown as 'ALL' | 'ACTIVE' | 'FROZEN' | 'GRADUATED')
          }
          disabled={!isAdmin}
          className="rounded-lg border border-white/[0.06] bg-surface-container-high px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
        >
          <option value="ALL">All</option>
          <option value="ACTIVE">Active</option>
          <option value="FROZEN">Frozen</option>
          <option value="GRADUATED">Graduated</option>
        </select>
        <select
          value={filterDepartment}
          onChange={(e) => setFilterDepartment(e.target as unknown as string)}
          disabled={!isAdmin}
          className="rounded-lg border border-white/[0.06] bg-surface-container-high px-3 py-2 text-sm ml-2 focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
        >
          <option value="ALL">Dept</option>
          <option value="Computer Science and Engineering">CSE</option>
          <option value="Electronics and Communication">ECE</option>
          <option value="Mechanical Engineering">Mech</option>
          <option value="Electrical and Electronics">EEE</option>
          <option value="Civil Engineering">Civil</option>
        </select>
      </div>

      {isAdmin ? (
        <div className="flex items-center gap-2 mb-3">
          <button
            className="rounded-lg border border-white/[0.06] bg-surface-container-high px-3 py-2 text-sm font-medium transition-colors hover:bg-white/[0.04] hover:text-on-surface"
            onClick={() => setShowBulkModal(true)}
          >
            <span className="material-symbols-outlined text-[14px]">
              select_all
            </span>
            Bulk Select{selectedIds.size > 0 ? `(${selectedIds.size})` : ''}
          </button>
          <button
            className="hidden sm:inline-flex rounded-lg border border-white/[0.06] bg-surface-container-high px-3 py-2 text-sm font-medium transition-colors"
            onClick={() => setBulkAction('FREEZE')}
            disabled={selectedIds.size === 0}
          >
            Freeze Selected
          </button>
          <button
            className="hidden sm:inline-flex ml-1 rounded-lg border border-white/[0.06] bg-surface-container-high px-3 py-2 text-sm font-medium transition-colors"
            onClick={() => setBulkAction('DELETE')}
            disabled={selectedIds.size === 0}
          >
            Delete Selected
          </button>
        </div>
      ) : (
        <p className="text-sm text-on-surface/60">
          Bulk actions available for administrators
        </p>
      )}

      {loading ? (
        <div className="p-8 text-center">
          <div
            className="h-12 w-12 animate-spin rounded-full border-4 border-primary/20 border-t-primary mx-auto mb-4"
          />
          <p className="text-base text-on-surface">Loading students...</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/[0.07]">
            <thead>
              <tr className="bg-surface/90 sticky top-0 z-10">
                <th
                  className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60"
                >
                  <input
                    type="checkbox"
                    onChange={handleSelectAll}
                    className="rounded w-4 h-4 border-gray-300 focus:ring-primary"
                  />
                </th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
                  Name
                </th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
                  Student ID
                </th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
                  Department
                </th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
                  Semester
                </th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
                  Status
                </th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {pageStudents.map((student) => {
                  const rollNo = student.rollNo;
                  return (
                    <Fragment key={student.id}>
                      <tr
                        className="border-b border-white/[0.05] hover:bg-white/[0.02] transition-colors"
                        onClick={() => handleViewStudent(student.id)}
                      >
                        <td className="p-3">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(student.id)}
                            onChange={(e) => handleToggleSelect(student.id)}
                            className="rounded w-4 h-4 border-gray-300 focus:ring-primary"
                          />
                        </td>
                        <td
                          className="p-3 font-medium cursor-pointer text-on-surface hover:underline"
                          onClick={() => handleViewStudent(student.id)}
                        >
                          {student.name}
                        </td>
                        <td className="p-3 font-mono text-[9px] uppercase tracking-wider text-on-surface/60">
                          {student.studentId}
                        </td>
                        <td className="p-3">
                          <span className="text-[10px] font-medium uppercase tracking-wider text-primary">
                            {student.department}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="text-[10px] font-medium uppercase tracking-wider text-on-surface/60">
                            {student.semester}
                          </span>
                        </td>
                        <td className="p-3">
                          <span
                            className={
                              student.status === 'ACTIVE'
                                ? 'px-2 py-1 rounded text-[9px] font-medium bg-primary/10 text-primary'
                                : student.status === 'FROZEN'
                                  ? 'px-2 py-1 rounded text-[9px] font-medium bg-error/10 text-error'
                                  : 'px-2 py-1 rounded text-[9px] font-medium bg-success/10 text-success'
                            }
                          >
                            {student.status}
                          </span>
                        </td>
                        <td className="p-3">
                          <button
                            className="text-on-surface-variant text-[10px]"
                            onClick={() => handleViewStudent(student.id)}
                          >
                            View
                          </button>
                        </td>
                      </tr>
                      <tr className="bg-white/[0.03]">
                        <td colSpan={7} className="p-3 text-on-surface/60">
                          <strong>Roll No:</strong> {rollNo}
                        </td>
                      </tr>
                    </Fragment>
                  )
                })}
            </tbody>
          </table>
        </div>
      )}

      {filteredStudents.length > 0 && pagination.page < totalPages ? (
        <div className="flex justify-between mt-4 text-sm text-on-surface/60">
          <span>
            Showing{' '}
            {startIndex + 1}-{' '}
            {Math.min(startIndex + pagination.pageSize, filteredStudents.length)}&nbsp;of{' '}
            {filteredStudents.length}
          </span>
          <div>
            <button
              onClick={() =>
                setPagination((p) => ({ ...p, page: p.page - 1 }))
              }
              disabled={pagination.page <= 1}
              className="hover:text-primary transition-colors"
            >
              Previous
            </button>
            <button
              onClick={() =>
                setPagination((p) => ({ ...p, page: p.page + 1 }))
              }
              disabled={pagination.page >= totalPages}
              className="hover:text-primary transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      ) : (
        <p className="mt-4 text-on-surface/60">No students found</p>
      )}

      {showBulkModal && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xl flex items-center justify-center p-4"
        >
          <div className="bg-surface/90 rounded-lg p-6 max-w-sm w-full">
            <h3 className="font-bold text-lg mb-4">Bulk Action</h3>
            <p className="text-sm text-on-surface/60 mb-6">
              Select students and choose an action:
            </p>
            <div className="space-y-3 mb-6">
              <button
                className="w-full rounded-lg border border-white/[0.06] bg-surface-container-high px-3 py-2 text-sm font-medium transition-colors hover:bg-white/[0.04] hover:text-on-surface"
                onClick={() => setBulkAction('FREEZE')}
              >
                Freeze Selected Students
              </button>
              <button
                className="w-full rounded-lg border border-white/[0.06] bg-surface-container-high px-3 py-2 text-sm font-medium transition-colors"
                onClick={() => setBulkAction('DELETE')}
              >
                Delete Selected Students
              </button>
              <button
                className="w-full rounded-lg border border-white/[0.06] bg-surface-container-high px-3 py-2 text-sm font-medium transition-colors hover:bg-white/[0.04] hover:text-on-surface"
                onClick={() => setShowBulkModal(false)}
              >
                Cancel
              </button>
            </div>
            <p className="text-xs text-on-surface/60">
              {selectedIds.size} students selected
            </p>
          </div>
        </div>
      )}
    </div>
  );
};