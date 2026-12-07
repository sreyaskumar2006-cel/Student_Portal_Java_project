"use client";

import React, { useState, useEffect, Fragment } from 'react';
import { useAuth } from '../../context/AuthContext';

interface UserRole {
  id: string;
  name: string;
  email: string;
  role: 'STUDENT' | 'FACULTY' | 'ADMIN';
  status: 'ACTIVE' | 'INACTIVE' | 'PENDING';
  department: string;
  joinedDate: string;
}

interface UsersAndRolesPageProps {
  onRefresh?: () => void;
}

export const AdminUsersAndRolesPage: React.FC<UsersAndRolesPageProps> = ({
  onRefresh,
}) => {
  const { isAdmin } = useAuth();
  const [users, setUsers] = useState<UserRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState<'ALL' | 'STUDENT' | 'FACULTY' | 'ADMIN'>('ALL');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'ACTIVE' | 'INACTIVE' | 'PENDING'>('ALL');

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/users', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (data.success) {
        setUsers(data.users || []);
      }
    } catch (err) {
      console.error('Failed to load users:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.name.toLowerCase().includes(search.toLowerCase()) ||
      user.email.toLowerCase().includes(search.toLowerCase()) ||
      user.department.toLowerCase().includes(search.toLowerCase());
    const matchesRole =
      filterRole === 'ALL' || user.role === filterRole;
    const matchesStatus =
      filterStatus === 'ALL' || user.status === filterStatus;
    return matchesSearch && matchesRole && matchesStatus;
  });

  const handleChangeRole = async (userId: string, newRole: 'STUDENT' | 'FACULTY' | 'ADMIN') => {
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'changeRole', userId, newRole }),
      });
      const data = await res.json();
      if (data.success) {
        alert('Role changed to ' + newRole);
        loadUsers();
      } else {
        alert('Failed to change role: ' + (data.message || ''));
      }
    } catch (err) {
      alert('Network error');
    }
  };

  const handleToggleStatus = async (userId: string, newStatus: 'ACTIVE' | 'INACTIVE' | 'PENDING') => {
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggleStatus', userId, newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        alert('Status updated to ' + newStatus);
        loadUsers();
      } else {
        alert('Failed to update status: ' + (data.message || ''));
      }
    } catch (err) {
      alert('Network error');
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary/20 border-t-primary mx-auto mb-4" />
        <p className="text-base text-on-surface">Loading users...</p>
      </div>
    );
  }

  return (
    <div className="p-4">
      <h2 className="font-bold text-lg text-on-surface mb-4">
        Users & Roles Management
      </h2>

      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <input
          type="text"
          placeholder="Search by name, email, or department..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 rounded-lg border border-white/[0.06] bg-surface-container-high px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
          disabled={!isAdmin}
        />
        <select
          value={filterRole}
          onChange={(e) =>
            setFilterRole(e.target as unknown as 'ALL' | 'STUDENT' | 'FACULTY' | 'ADMIN')
          }
          disabled={!isAdmin}
          className="rounded-lg border border-white/[0.06] bg-surface-container-high px-3 py-2 text-sm ml-2 focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
        >
          <option value="ALL">Role</option>
          <option value="STUDENT">Student</option>
          <option value="FACULTY">Faculty</option>
          <option value="ADMIN">Admin</option>
        </select>
        <select
          value={filterStatus}
          onChange={(e) =>
            setFilterStatus(e.target as unknown as 'ALL' | 'ACTIVE' | 'INACTIVE' | 'PENDING')
          }
          disabled={!isAdmin}
          className="rounded-lg border border-white/[0.06] bg-surface-container-high px-3 py-2 text-sm ml-2 focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
        >
          <option value="ALL">Status</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
          <option value="PENDING">Pending</option>
        </select>
      </div>

      {loading ? (
        <div className="p-8 text-center">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary/20 border-t-primary mx-auto mb-4" />
          <p className="text-base text-on-surface">Loading users...</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/[0.07]">
            <thead>
              <tr className="bg-surface/90 sticky top-0 z-10">
                <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">Name</th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">Email</th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">Role</th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">Department</th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">Status</th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => (
                <Fragment key={user.id}>
                  <tr
                    className="border-b border-white/[0.05] hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="p-3 font-medium cursor-pointer text-on-surface hover:underline">
                      {user.name}
                    </td>
                    <td className="p-3 font-mono text-[9px] uppercase tracking-wider text-on-surface/60">
                      {user.email}
                    </td>
                    <td className="p-3">
                      <span
                        className={user.role === 'STUDENT' ? 'text-primary' : user.role === 'FACULTY' ? 'text-cyan-400' : 'text-purple-400'}
                      >
                        {user.role}
                      </span>
                    </td>
                    <td className="p-3 text-[10px] text-on-surface/60">
                      {user.department}
                    </td>
                    <td className="p-3">
                      <span
                        className={
                          user.status === 'ACTIVE'
                            ? 'px-2 py-1 rounded text-[9px] font-medium bg-primary/10 text-primary'
                            : user.status === 'INACTIVE'
                              ? 'px-2 py-1 rounded text-[9px] font-medium bg-warning/10 text-warning'
                              : 'px-2 py-1 rounded text-[9px] font-medium bg-purple/10 text-purple-300'
                        }
                      >
                        {user.status}
                      </span>
                    </td>
                    <td className="p-3">
                      <button
                        className="text-primary text-[10px] hover:underline mr-2"
                        onClick={() => handleChangeRole(user.id, 'STUDENT')}
                        title="Change to Student"
                      >
                        Student
                      </button>
                      <button
                        className="text-cyan-400 text-[10px] hover:underline mr-2"
                        onClick={() => handleChangeRole(user.id, 'FACULTY')}
                        title="Change to Faculty"
                      >
                        Faculty
                      </button>
                      <button
                        className="text-purple-400 text-[10px] hover:underline"
                        onClick={() => handleChangeRole(user.id, 'ADMIN')}
                        title="Change to Admin"
                      >
                        Admin
                      </button>
                      <button
                        className={user.status === 'ACTIVE' ? 'text-warning' : 'text-purple-300'}
                        onClick={() => handleToggleStatus(user.id, user.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE')}
                        title={user.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                      >
                        {user.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                  {user.department && (
                    <tr className="bg-white/[0.03]">
                      <td colSpan={6} className="p-3 text-on-surface/60 font-mono text-xs">
                        <strong>Department:</strong> {user.department}
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-6 text-right">
        <p className="text-sm text-on-surface/60">
          {filteredUsers.length} of {users.length} users{' '}
          {filteredUsers.length > 0 ? 'showing' : 'no'} matching
        </p>
      </div>
    </div>
  );
};