import React, { useState } from 'react';
import { User, AcademicRecord, ProfileEditRequest } from '../types';
import { firestoreService } from '../services/firestoreService';
import {
  UserCheck,
  ShieldCheck,
  Phone,
  Mail,
  MapPin,
  Lock,
  Edit3,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileCheck2,
  Download,
  FileSpreadsheet,
  FileText,
} from 'lucide-react';
import { generateAcademicReportPDF } from '../utils/pdfGenerator';

interface ProfileViewProps {
  user: User;
  academic: AcademicRecord;
  requests: ProfileEditRequest[];
  onRefreshRequests?: () => void;
  onRefreshUser?: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  academic,
  requests,
}) => {
  const [showEditModal, setShowEditModal] = useState(false);
  const [editPhone, setEditPhone] = useState(user.phone || '');
  const [editAddress, setEditAddress] = useState(user.address || '');
  const [editReason, setEditReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleDownloadPDF = async () => {
    setIsExportingPdf(true);
    try {
      generateAcademicReportPDF(user, academic);
      setFeedbackMsg({
        type: 'success',
        text: `✓ Progress report exported successfully as PDF: BMCE_Academic_Progress_Report_${(user.studentId || 'STUDENT')}.pdf`,
      });
      setTimeout(() => setFeedbackMsg(null), 5000);
    } catch (err: any) {
      setFeedbackMsg({
        type: 'error',
        text: `Failed to generate PDF: ${err.message || 'Unknown error'}`,
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const studentRequests = requests.filter(
    r => r.studentDbId === user.id || r.studentId === user.studentId || r.email === user.email
  );

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFeedbackMsg(null);

    try {
      await firestoreService.submitProfileRequest({
        studentDbId: user.id,
        studentId: user.studentId || 'BMC24CS083',
        studentName: user.name,
        email: user.email,
        changes: {
          phone: editPhone,
          address: editAddress,
        },
        reason: editReason || 'Personal details change request submitted by student.',
      });

      setFeedbackMsg({
        type: 'success',
        text: 'Request submitted to live Firestore! As per BMCE College security policy (Section 2.2.4), contact and address changes are queued for Administrator verification before updating your live profile.',
      });
      setShowEditModal(false);
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.message || 'Submission error.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-[#0c1324] border border-cyan-900/30 rounded-2xl p-4 sm:p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2.5">
            <UserCheck className="w-6 h-6 text-cyan-400" />
            <span>Student Profile</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Institutional demographic data, academic standing, and administrative change verification workflow.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap self-start sm:self-center">
          <button
            onClick={handleDownloadPDF}
            disabled={isExportingPdf}
            className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl shadow-md shadow-emerald-500/20 flex items-center gap-2 transition disabled:opacity-50 cursor-pointer"
            title="Download complete academic progress report as official PDF"
          >
            <Download className={`w-4 h-4 ${isExportingPdf ? 'animate-bounce' : ''}`} />
            <span>{isExportingPdf ? 'Generating PDF...' : 'Download Progress Report (PDF)'}</span>
          </button>

          <button
            onClick={() => {
              setShowEditModal(true);
              setFeedbackMsg(null);
            }}
            className="px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl shadow-md shadow-cyan-500/20 flex items-center gap-2 transition cursor-pointer"
          >
            <Edit3 className="w-4 h-4" />
            <span>Request Profile Edit</span>
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-start gap-2.5 ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
              : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
          }`}
        >
          {feedbackMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          )}
          <span>{feedbackMsg.text}</span>
        </div>
      )}

      {/* Profile Details Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Personal Details Card */}
        <div className="bg-[#0c1324] border border-cyan-900/30 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <span>Personal Details</span>
            </h2>
            <span className="text-[10px] font-mono bg-cyan-950 text-cyan-400 border border-cyan-800 px-2 py-0.5 rounded">
              Verified Student
            </span>
          </div>

          <div className="space-y-3.5 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-slate-500 uppercase tracking-wider block text-[10px] font-semibold">
                  Full Name
                </span>
                <span className="font-bold text-slate-100 text-sm">{user.name}</span>
              </div>
              <div>
                <span className="text-slate-500 uppercase tracking-wider block text-[10px] font-semibold">
                  Roll No
                </span>
                <span className="font-bold text-slate-100 text-sm">{user.rollNo || 41}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-slate-500 uppercase tracking-wider block text-[10px] font-semibold">
                  Student ID (Permanent)
                </span>
                <span className="font-mono font-bold text-cyan-400 text-sm flex items-center gap-1.5">
                  {user.studentId || 'BMC24CS083'}
                  <span title="Locked identifying field">
                    <Lock className="w-3 h-3 text-slate-500" />
                  </span>
                </span>
              </div>
              <div>
                <span className="text-slate-500 uppercase tracking-wider block text-[10px] font-semibold">
                  Current Semester
                </span>
                <span className="font-bold text-slate-100 text-sm">Semester {user.semester || 5}</span>
              </div>
            </div>

            <div>
              <span className="text-slate-500 uppercase tracking-wider block text-[10px] font-semibold">
                Department
              </span>
              <span className="font-semibold text-slate-200">{user.department}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="text-slate-500 uppercase tracking-wider block text-[10px] font-semibold">
                  Institutional Email
                </span>
                <span className="font-medium text-slate-300 flex items-center gap-1.5 mt-0.5 font-mono">
                  <Mail className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="truncate">{user.email}</span>
                </span>
              </div>
              <div>
                <span className="text-slate-500 uppercase tracking-wider block text-[10px] font-semibold">
                  Contact Phone
                </span>
                <span className="font-medium text-slate-300 flex items-center gap-1.5 mt-0.5">
                  <Phone className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  {user.phone || '+91 7593933552'}
                </span>
              </div>
            </div>

            <div>
              <span className="text-slate-500 uppercase tracking-wider block text-[10px] font-semibold">
                Residential / Permanent Address
              </span>
              <span className="font-medium text-slate-300 flex items-start gap-1.5 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                {user.address || 'Lake View, Sasthamcotta – 690520, Kollam, Kerala'}
              </span>
            </div>
          </div>
        </div>

        {/* Academic Performance Card */}
        <div className="bg-[#0c1324] border border-cyan-900/30 rounded-2xl p-6 shadow-xl space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-bold text-white">Academic Performance</h2>
              <span className="text-[10px] text-slate-400">KTU B.Tech Semester {user.semester || academic.semester || 5}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleDownloadPDF}
                disabled={isExportingPdf}
                className="px-2.5 py-1 bg-emerald-950/60 hover:bg-emerald-900/60 text-emerald-300 border border-emerald-800/60 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 transition cursor-pointer"
                title="Download progress report as PDF"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>Export PDF</span>
              </button>
              <span className="text-[10px] font-mono bg-emerald-950 text-emerald-400 border border-emerald-800 px-2 py-0.5 rounded">
                KTU B.Tech
              </span>
            </div>
          </div>

          {/* 4 Metric Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 text-center">
              <span className="text-[10px] text-slate-400 font-semibold block">CURRENT GPA</span>
              <span className="text-xl font-black text-cyan-400">{academic.gpa.toFixed(1)}</span>
            </div>
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 text-center">
              <span className="text-[10px] text-slate-400 font-semibold block">ATTENDANCE</span>
              <span className="text-xl font-black text-emerald-400">{academic.attendancePercentage.toFixed(1)}%</span>
            </div>
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 text-center">
              <span className="text-[10px] text-slate-400 font-semibold block">LAST EXAM</span>
              <span className="text-xl font-black text-indigo-400">{academic.lastExamGrade}</span>
            </div>
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 text-center">
              <span className="text-[10px] text-slate-400 font-semibold block">BACKLOGS</span>
              <span className="text-xl font-black text-emerald-400">{academic.backlogs}</span>
            </div>
          </div>

          {/* Attendance Tracking Bar */}
          <div className="space-y-2 pt-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-300">Attendance Tracking</span>
              <span className="font-mono text-cyan-400">Overall: {academic.attendancePercentage}%</span>
            </div>
            <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-700">
              <div
                className="h-full bg-gradient-to-r from-cyan-500 via-teal-400 to-emerald-400 rounded-full"
                style={{ width: `${academic.attendancePercentage}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-400">
              Required minimum for University examination registration is 75% (85% for internal honor roll).
            </p>
          </div>
        </div>
      </div>

      {/* Profile Edit Requests Workflow History */}
      <div className="bg-[#0c1324] border border-cyan-900/30 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-purple-400" />
              <span>Profile Change Request History (Firestore Live Stream)</span>
            </h3>
            <p className="text-xs text-slate-400">
              Administrative verification audit trail for contact and address updates.
            </p>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            {studentRequests.length} Submitted
          </span>
        </div>

        {studentRequests.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-500">
            No profile modification requests submitted yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {studentRequests.map(req => (
              <div key={req.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-200">
                      Request ID: <span className="font-mono text-cyan-400">{req.id}</span>
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
                        req.status === 'APPROVED'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : req.status === 'PENDING'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                      }`}
                    >
                      {req.status}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {new Date(req.requestedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="text-slate-300">
                    <span className="text-slate-400">Changes: </span>
                    {req.changes?.phone && <span className="mr-2">Phone: <span className="font-mono text-cyan-300">{req.changes.phone}</span></span>}
                    {req.changes?.address && <span>Address: <span className="text-slate-200">{req.changes.address}</span></span>}
                  </div>
                  {req.reason && (
                    <div className="text-[11px] text-slate-400 italic">
                      " {req.reason} "
                    </div>
                  )}
                  {req.adminRemarks && (
                    <div className="text-[11px] text-purple-300 font-medium">
                      Admin Remarks: {req.adminRemarks}
                    </div>
                  )}
                </div>

                <div className="text-right shrink-0">
                  {req.status === 'PENDING' && (
                    <span className="text-[11px] text-amber-400 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Awaiting Admin Approval
                    </span>
                  )}
                  {req.status === 'APPROVED' && (
                    <span className="text-[11px] text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Committed to Database
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Profile Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#0c1324] border border-cyan-500/40 rounded-2xl max-w-lg w-full p-6 shadow-2xl text-slate-100 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white">Submit Profile Edit Request</h3>
                <p className="text-xs text-cyan-400">
                  BMCE Data Governance Workflow (Section 2.2.4)
                </p>
              </div>
              <button
                onClick={() => setShowEditModal(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitRequest} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">
                  Locked Attributes (Read Only)
                </label>
                <div className="p-2.5 bg-slate-900/80 rounded-lg border border-slate-800 flex items-center justify-between text-slate-400 font-mono">
                  <span>Student ID: {user.studentId || 'BMC24CS083'}</span>
                  <span>Dept: CSE</span>
                  <span>Sem: 5</span>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-semibold">
                  New Phone Number
                </label>
                <input
                  type="text"
                  value={editPhone}
                  onChange={e => setEditPhone(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-semibold">
                  New Residential Address
                </label>
                <textarea
                  rows={3}
                  value={editAddress}
                  onChange={e => setEditAddress(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-semibold">
                  Reason for Update *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Changed hostel or phone contact"
                  value={editReason}
                  onChange={e => setEditReason(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="bg-amber-950/30 border border-amber-500/30 p-3 rounded-lg text-[11px] text-amber-200">
                Notice: Changes are submitted to Cloud Firestore and will only be applied to your live student record once reviewed and approved by the academic officer.
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-lg transition disabled:opacity-50"
                >
                  {isSubmitting ? 'Writing to Firestore...' : 'Send Request to Admin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
