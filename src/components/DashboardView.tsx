import React from 'react';
import { User, AcademicRecord, ExamNotice } from '../types';
import { NavTab } from './Sidebar';
import {
  TrendingUp,
  Clock,
  AlertTriangle,
  CreditCard,
  Calendar,
  BookOpen,
  FileEdit,
  FileText,
  ChevronRight,
  Award,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

interface DashboardViewProps {
  user: User;
  academic: AcademicRecord;
  examNotice: ExamNotice;
  onNavigate: (tab: NavTab) => void;
  pendingRequestCount: number;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  user,
  academic,
  examNotice,
  onNavigate,
  pendingRequestCount,
}) => {
  return (
    <div className="space-y-6">
      {/* Welcome & Status Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-cyan-950/40 via-slate-900 to-indigo-950/40 p-6 rounded-2xl border border-cyan-800/30">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Welcome Back {user.name.split(' ')[0]} !
            </h1>
            <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs px-2.5 py-0.5 rounded-full font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Enrolled Active
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Department of Computer Science and Engineering • Semester {user.semester || 5} • Roll No: {user.rollNo || 41} ({user.studentId})
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('self-improvement')}
            className="px-4 py-2 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-xs font-semibold rounded-xl flex items-center gap-2 transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            AI Recommendations
          </button>
          <button
            onClick={() => onNavigate('profile')}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold rounded-xl flex items-center gap-2 transition"
          >
            <FileEdit className="w-3.5 h-3.5 text-slate-400" />
            View Profile
          </button>
        </div>
      </div>

      {/* 4 Stat Cards Matching Appendix B Screenshot 2 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* GPA */}
        <div className="bg-[#0c1324] border border-cyan-900/30 rounded-xl p-5 shadow-lg relative overflow-hidden group hover:border-cyan-500/50 transition">
          <div className="absolute top-0 right-0 w-24 h-24 bg-cyan-500/5 rounded-full blur-xl group-hover:bg-cyan-500/10 transition" />
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span className="font-semibold uppercase tracking-wider text-cyan-300">GPA (CURRENT)</span>
            <Award className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-3xl font-extrabold text-white tracking-tight">{academic.gpa.toFixed(1)}</div>
          <div className="text-[11px] text-emerald-400 font-medium mt-1 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" /> Top 10% in CSE Batch
          </div>
        </div>

        {/* ATTENDANCE */}
        <div className="bg-[#0c1324] border border-cyan-900/30 rounded-xl p-5 shadow-lg relative overflow-hidden group hover:border-emerald-500/50 transition">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-xl group-hover:bg-emerald-500/10 transition" />
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span className="font-semibold uppercase tracking-wider text-emerald-300">ATTENDANCE</span>
            <Clock className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-extrabold text-white tracking-tight">
            {academic.attendancePercentage.toFixed(1)}%
          </div>
          <div className="text-[11px] text-emerald-400 font-medium mt-1">
            Well above KTU 85% requirement
          </div>
        </div>

        {/* BACKLOGS */}
        <div className="bg-[#0c1324] border border-cyan-900/30 rounded-xl p-5 shadow-lg relative overflow-hidden group hover:border-indigo-500/50 transition">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-xl group-hover:bg-indigo-500/10 transition" />
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span className="font-semibold uppercase tracking-wider text-indigo-300">BACKLOGS</span>
            <AlertTriangle className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-3xl font-extrabold text-white tracking-tight">{academic.backlogs}</div>
          <div className="text-[11px] text-indigo-300 font-medium mt-1">
            Clear academic record
          </div>
        </div>

        {/* FEE PENDING */}
        <div className="bg-[#0c1324] border border-cyan-900/30 rounded-xl p-5 shadow-lg relative overflow-hidden group hover:border-amber-500/50 transition">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-xl group-hover:bg-amber-500/10 transition" />
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span className="font-semibold uppercase tracking-wider text-amber-300">FEE PENDING</span>
            <CreditCard className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-extrabold text-white tracking-tight">
            ₹{academic.feePending.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-400 font-medium mt-1">
            Sem 5 Tuition (Total ₹{academic.totalFee.toLocaleString('en-IN')})
          </div>
        </div>
      </div>

      {/* Main Grid: Notifications & Reminders + Study Resources */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Notifications & Reminders (2 Cols) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-[#0c1324] border border-cyan-900/30 rounded-2xl p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <span>Notifications & Reminders</span>
              </h2>
              <span className="text-xs text-cyan-400 bg-cyan-950/60 px-2.5 py-1 rounded-md border border-cyan-800/40">
                Live Notice Board
              </span>
            </div>

            {/* Next Major Exam Banner */}
            <div className="p-4 bg-gradient-to-r from-rose-950/50 via-slate-900 to-slate-900 rounded-xl border border-rose-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="bg-rose-500 text-slate-950 text-[10px] font-black uppercase px-2 py-0.5 rounded">
                    Upcoming Exam
                  </span>
                  <span className="text-xs text-slate-400">{examNotice.date}</span>
                </div>
                <div className="text-sm font-bold text-white">
                  {examNotice.title}
                </div>
                <div className="text-xs text-slate-400">
                  Venue: <span className="text-slate-200">{examNotice.hall}</span> • Time: <span className="text-slate-200">{examNotice.time}</span>
                </div>
              </div>

              <button
                onClick={() => onNavigate('resources')}
                className="px-3 py-2 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-xs font-semibold rounded-lg self-start sm:self-center shrink-0 transition"
              >
                View Exam Notes
              </button>
            </div>

            {/* Quick 4 Action Tiles (Green, Orange, Purple, Pink) from Appendix B */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <button
                onClick={() => onNavigate('timetable')}
                className="p-4 bg-emerald-950/30 hover:bg-emerald-900/40 border border-emerald-500/30 rounded-xl flex flex-col items-center justify-center gap-2 transition group text-center"
              >
                <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition">
                  <Calendar className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-emerald-300">Timetable</span>
                <span className="text-[10px] text-slate-400">Class Schedule</span>
              </button>

              <button
                onClick={() => onNavigate('resources')}
                className="p-4 bg-amber-950/30 hover:bg-amber-900/40 border border-amber-500/30 rounded-xl flex flex-col items-center justify-center gap-2 transition group text-center"
              >
                <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-400 group-hover:scale-110 transition">
                  <BookOpen className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-amber-300">Notes & Slides</span>
                <span className="text-[10px] text-slate-400">Study Materials</span>
              </button>

              <button
                onClick={() => onNavigate('profile')}
                className="p-4 bg-purple-950/30 hover:bg-purple-900/40 border border-purple-500/30 rounded-xl flex flex-col items-center justify-center gap-2 transition group text-center"
              >
                <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center text-purple-400 group-hover:scale-110 transition">
                  <FileEdit className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-purple-300">Request Edit</span>
                <span className="text-[10px] text-slate-400">Update Profile</span>
              </button>

              <button
                onClick={() => onNavigate('resources')}
                className="p-4 bg-pink-950/30 hover:bg-pink-900/40 border border-pink-500/30 rounded-xl flex flex-col items-center justify-center gap-2 transition group text-center"
              >
                <div className="w-10 h-10 rounded-lg bg-pink-500/20 flex items-center justify-center text-pink-400 group-hover:scale-110 transition">
                  <FileText className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-pink-300">KTU Syllabus</span>
                <span className="text-[10px] text-slate-400">Scheme & Rules</span>
              </button>
            </div>
          </div>

          {/* Subject-Wise Attendance Breakdown */}
          <div className="bg-[#0c1324] border border-cyan-900/30 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <span>Subject-Wise Attendance Tracking</span>
              </h3>
              <span className="text-xs text-slate-400 font-mono">Overall: 92.5%</span>
            </div>

            <div className="space-y-3">
              {academic.attendanceBreakdown.map(item => (
                <div key={item.subjectCode} className="space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-medium text-slate-200">
                      {item.subjectCode} - {item.subjectName}
                    </span>
                    <span className="font-mono text-cyan-300 font-semibold">
                      {item.percentage}% ({item.attendedClasses}/{item.totalClasses})
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        item.percentage >= 90
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                          : item.percentage >= 85
                          ? 'bg-gradient-to-r from-cyan-500 to-blue-500'
                          : 'bg-gradient-to-r from-amber-500 to-rose-500'
                      }`}
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Study Resources Quick Card & Recent Uploads */}
        <div className="space-y-6">
          {/* Study Resources Card Matching Appendix B Screenshot 2 */}
          <div className="bg-[#0c1324] border border-cyan-900/30 rounded-2xl p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-white">Study Resources</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Quick access to subject notes and essential KTU reference materials curated by BMCE faculty.
            </p>
            <button
              onClick={() => onNavigate('resources')}
              className="w-full py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl shadow-md shadow-cyan-500/20 transition flex items-center justify-center gap-2"
            >
              <span>Open Repository</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Academic Internal Marks Preview */}
          <div className="bg-[#0c1324] border border-cyan-900/30 rounded-2xl p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Internal Assessment Marks
              </span>
              <span className="text-[10px] text-cyan-400 font-mono">Series I & II</span>
            </div>

            <div className="divide-y divide-slate-800/60 text-xs">
              {academic.grades.slice(0, 4).map(g => (
                <div key={g.subjectCode} className="py-2 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-slate-200">{g.subjectCode}</div>
                    <div className="text-[11px] text-slate-400">{g.subjectName}</div>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-bold text-cyan-300">{g.totalInternal}/50</span>
                    <span className="ml-2 px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800 font-mono text-[10px]">
                      {g.grade}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => onNavigate('profile')}
              className="w-full text-center text-xs text-cyan-400 hover:text-cyan-300 pt-2 block font-medium"
            >
              View Full Grade Sheet & Credits →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
