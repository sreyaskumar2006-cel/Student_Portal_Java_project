import React, { useState } from 'react';
import { User, Classmate } from '../types';
import {
  GraduationCap,
  Users,
  CheckCircle,
  FileCheck,
  Send,
  Calendar,
  Award,
  BookOpen,
} from 'lucide-react';

interface FacultyPortalViewProps {
  user: User;
  classmates: Classmate[];
}

export const FacultyPortalView: React.FC<FacultyPortalViewProps> = ({ user, classmates }) => {
  const [selectedSubject, setSelectedSubject] = useState('CST301 Theory of Computation');
  const [announcementText, setAnnouncementText] = useState('');
  const [announcedSuccess, setAnnouncedSuccess] = useState(false);
  const [attendanceSheet, setAttendanceSheet] = useState<Record<string, boolean>>(
    classmates.reduce((acc, c) => ({ ...acc, [c.id]: true }), {})
  );

  const toggleStudentAttendance = (id: string) => {
    setAttendanceSheet(prev => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handlePostAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcementText.trim()) return;
    setAnnouncedSuccess(true);
    setTimeout(() => {
      setAnnouncedSuccess(false);
      setAnnouncementText('');
    }, 4000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-[#0c1324] border border-emerald-900/40 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <GraduationCap className="w-6 h-6 text-emerald-400" />
            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              Faculty & Instructor Console
            </h1>
            <span className="text-xs bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-mono">
              Faculty: {user.name}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Department of Computer Science & Engineering • Active Course: {selectedSubject}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedSubject}
            onChange={e => setSelectedSubject(e.target.value)}
            className="bg-slate-900 border border-emerald-800/60 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-400 font-semibold"
          >
            <option value="CST301 Theory of Computation">CST301 - Theory of Computation</option>
            <option value="CST303 Design & Analysis of Algorithms">CST303 - Design & Analysis of Algorithms</option>
            <option value="CSL331 Algorithms Laboratory">CSL331 - Algorithms Laboratory</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Quick Class Attendance Roll Call */}
        <div className="lg:col-span-2 bg-[#0c1324] border border-emerald-950 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-400" />
                <span>Lecture Attendance Roll Call (Period 1 Today)</span>
              </h2>
              <p className="text-xs text-slate-400">
                Click student row to toggle Present / Absent status before committing to university registry.
              </p>
            </div>
            <span className="text-xs font-mono text-emerald-400 font-bold">
              {Object.values(attendanceSheet).filter(Boolean).length}/{classmates.length} Present
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[460px] overflow-y-auto pr-1">
            {classmates.map(c => {
              const isPresent = attendanceSheet[c.id] ?? true;
              return (
                <div
                  key={c.id}
                  onClick={() => toggleStudentAttendance(c.id)}
                  className={`p-3 rounded-xl border text-xs cursor-pointer flex items-center justify-between transition ${
                    isPresent
                      ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                      : 'bg-rose-950/20 border-rose-500/30 text-rose-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-6 h-6 rounded-md flex items-center justify-center font-bold text-[11px] ${
                        isPresent ? 'bg-emerald-500 text-slate-950' : 'bg-rose-500 text-white'
                      }`}
                    >
                      {c.rollNo}
                    </span>
                    <div>
                      <div className="font-bold text-white">{c.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{c.studentId}</div>
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                      isPresent
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-rose-500/20 text-rose-400'
                    }`}
                  >
                    {isPresent ? 'PRESENT' : 'ABSENT'}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="pt-2 flex justify-end">
            <button
              onClick={() => alert('Attendance record committed to KTU academic server successfully!')}
              className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl transition shadow-lg shadow-emerald-500/20"
            >
              Commit Attendance to KTU
            </button>
          </div>
        </div>

        {/* Right Column: Instructor Broadcast Notice */}
        <div className="space-y-6">
          <div className="bg-[#0c1324] border border-emerald-950 rounded-2xl p-6 shadow-xl space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Send className="w-4 h-4 text-emerald-400" />
              <span>Broadcast Class Notice</span>
            </h3>
            <p className="text-xs text-slate-400">
              Instant notification sent to all enrolled students in {selectedSubject}.
            </p>

            {announcedSuccess && (
              <div className="p-3 bg-emerald-950 border border-emerald-500 rounded-lg text-xs text-emerald-300">
                Notice broadcast to 5th Sem CSE student portal!
              </div>
            )}

            <form onSubmit={handlePostAnnouncement} className="space-y-3 text-xs">
              <textarea
                rows={4}
                required
                value={announcementText}
                onChange={e => setAnnouncementText(e.target.value)}
                placeholder="e.g. Next Monday TOC mid-term preparation lecture will start sharp at 9:10 AM in LH-302. Bring your state diagram tutorial sheets."
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white focus:outline-none focus:border-emerald-400"
              />

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold uppercase tracking-wider text-xs rounded-xl shadow-md transition"
              >
                Post Broadcast
              </button>
            </form>
          </div>

          <div className="bg-[#0c1324] border border-slate-800 rounded-2xl p-5 text-xs space-y-2">
            <div className="font-bold text-slate-200">KTU Assessment Rubric:</div>
            <div className="text-slate-400 space-y-1 text-[11px]">
              <div>• Internal Exam I: 25 Marks</div>
              <div>• Internal Exam II: 25 Marks</div>
              <div>• Assignments & Tutorials: 10 Marks</div>
              <div>• Attendance Weightage: 5 Marks</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
