"use client";

import React, { useState, useEffect, Fragment } from 'react';
import { useAuth } from '../../context/AuthContext';

interface ApprovalRequest {
  id: string;
  studentId: string;
  name: string;
  email: string;
  studentType: 'NEW' | 'TRANSFER' | 'READMIT';
  requestedAt: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  type: 'REGISTRATION' | 'PROFILE_CHANGE';
  details?: string;
}

interface ApprovalsPageProps {
  onRefresh?: () => void;
}

export const AdminApprovalsPage: React.FC<ApprovalsPageProps> = ({
  onRefresh,
}) => {
  const { isAdmin } = useAuth();
  const [requests, setRequests] = useState<ApprovalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [filterType, setFilterType] = useState<'ALL' | 'REGISTRATION' | 'PROFILE_CHANGE'>('ALL');

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/approvals', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (data.success) {
        setRequests(data.requests || []);
      }
    } catch (err) {
      console.error('Failed to load approvals:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredRequests = requests.filter((request) => {
    const matchesSearch =
      request.name.toLowerCase().includes(search.toLowerCase()) ||
      request.studentId.toLowerCase().includes(search.toLowerCase()) ||
      request.email.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = filterStatus === 'ALL' || request.status === filterStatus;
    const matchesType = filterType === 'ALL' || request.type === filterType;
    return matchesSearch && matchesStatus && matchesType;
  });

  const handleApprove = async (requestId: string) => {
    try {
      const res = await fetch('/api/approvals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'approve', requestId }),
      });
      const data = await res.json();
      if (data.success) {
        alert('Request approved');
        loadRequests();
      } else {
        alert('Failed to approve: ' + (data.message || ''));
      }
    } catch (err) {
      alert('Network error');
    }
  };

  const handleReject = async (requestId: string) => {
    try {
      const res = await fetch('/api/approvals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reject', requestId }),
      });
      const data = await res.json();
      if (data.success) {
        alert('Request rejected');
        loadRequests();
      } else {
        alert('Failed to reject: ' + (data.message || ''));
      }
    } catch (err) {
      alert('Network error');
    }
  };

  return (
    <div className="p-4">
      <h2 className="font-bold text-lg text-on-surface mb-4">
        Approvals Queue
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
            setFilterStatus(e.target as unknown as 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED')
          }
          disabled={!isAdmin}
          className="rounded-lg border border-white/[0.06] bg-surface-container-high px-3 py-2 text-sm ml-2 focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
        >
          <option value="ALL">All</option>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target as unknown as 'ALL' | 'REGISTRATION' | 'PROFILE_CHANGE')}
          disabled={!isAdmin}
          className="rounded-lg border border-white/[0.06] bg-surface-container-high px-3 py-2 text-sm ml-2 focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
        >
          <option value="ALL">Type</option>
          <option value="REGISTRATION">Registration</option>
          <option value="PROFILE_CHANGE">Profile Change</option>
        </select>
      </div>

      {loading ? (
        <div className="p-8 text-center">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary/20 border-t-primary mx-auto mb-4" />
          <p className="text-base text-on-surface">Loading approvals...</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/[0.07]">
            <thead>
              <tr className="bg-surface/90 sticky top-0 z-10">
                <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
                  Request ID
                </th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
                  Student
                </th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
                  Email
                </th>
                <th className="p-3 text-[10px] uppercase tracking-wider text-on-surface/60">
                  Type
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
              {filteredRequests.map((request) => (
                <Fragment key={request.id}>
                  <tr
                    className="border-b border-white/[0.05] hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="p-3 font-mono text-[9px] uppercase tracking-wider text-on-surface/60">
                      {request.id}
                    </td>
                    <td className="p-3 font-medium cursor-pointer text-on-surface hover:underline">
                      {request.name}
                    </td>
                    <td className="p-3 font-mono text-[9px] uppercase tracking-wider text-on-surface/60">
                      {request.email}
                    </td>
                    <td className="p-3">
                      <span
                        className={request.type === 'REGISTRATION' ? 'text-primary' : 'text-cyan-400'}
                      >
                        {request.type}
                      </span>
                    </td>
                    <td className="p-3">
                      <span
                        className={
                          request.status === 'PENDING'
                            ? 'px-2 py-1 rounded text-[9px] font-medium bg-warning/10 text-warning'
                            : request.status === 'APPROVED'
                              ? 'px-2 py-1 rounded text-[9px] font-medium bg-success/10 text-success'
                              : 'px-2 py-1 rounded text-[9px] font-medium bg-error/10 text-error'
                        }
                      >
                        {request.status}
                      </span>
                    </td>
                    <td className="p-3">
                      <button
                        className="text-primary text-[10px] hover:underline"
                        onClick={() => handleApprove(request.id)}
                        disabled={request.status !== 'PENDING'}
                        title="Approve request"
                      >
                        Approve
                      </button>
                      <button
                        className="text-error text-[10px] hover:underline ml-2"
                        onClick={() => handleReject(request.id)}
                        disabled={request.status !== 'PENDING'}
                        title="Reject request"
                      >
                        Reject
                      </button>
                    </td>
                  </tr>
                  {request.details && (
                    <tr className="bg-white/[0.03]">
                      <td colSpan={6} className="p-3 text-on-surface/60 font-mono text-xs">
                        <strong>Details:</strong> {request.details}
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
          {filteredRequests.length} of {requests.length} requests{' '}
          {filteredRequests.length > 0 ? 'showing' : 'no'} matching
        </p>
      </div>
    </div>
  );
};