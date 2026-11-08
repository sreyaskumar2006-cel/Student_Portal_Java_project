import React, { useState } from 'react';
import { Classmate } from '../types';
import { Users, Search, Mail, Phone, Award, Clock } from 'lucide-react';

interface ClassmatesViewProps {
  classmates: Classmate[];
}

export const ClassmatesView: React.FC<ClassmatesViewProps> = ({ classmates }) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = classmates.filter(c => {
    const q = searchQuery.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.studentId.toLowerCase().includes(q) ||
      c.rollNo.toString().includes(q) ||
      c.department.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header with Search */}
      <div className="bg-[#0c1324] border border-cyan-900/30 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <Users className="w-6 h-6 text-cyan-400" />
            <h1 className="text-2xl font-extrabold text-white tracking-tight">Classmates List</h1>
            <span className="text-xs bg-cyan-950 text-cyan-400 border border-cyan-800 px-2 py-0.5 rounded font-mono">
              {filtered.length} Students
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Department of Computer Science and Engineering • Batch of 2022–2026
          </p>
        </div>

        {/* Search Bar matching Appendix B Screenshot 5 */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search by Name or Roll..."
            className="w-full bg-slate-900/90 border border-slate-700/80 focus:border-cyan-400 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none transition shadow-inner"
          />
        </div>
      </div>

      {/* Grid of Classmate Cards matching Appendix B Screenshot 5 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filtered.map(student => (
          <div
            key={student.id}
            className="bg-[#0c1324] border border-cyan-950/60 hover:border-cyan-500/50 rounded-xl p-4 shadow-lg transition duration-200 group flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-9 h-9 rounded-lg ${student.avatarBg} text-white flex items-center justify-center font-bold text-sm shadow-md group-hover:scale-105 transition`}
                  >
                    {student.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-100 text-sm group-hover:text-cyan-300 transition">
                      {student.name}
                    </h3>
                    <div className="text-[10px] text-slate-400 font-mono">
                      Roll {student.rollNo} • {student.studentId}
                    </div>
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-slate-400 mb-3 space-y-1 bg-slate-900/50 p-2 rounded-lg border border-slate-800/80">
                <div className="truncate text-slate-300">{student.department}</div>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="flex items-center gap-1 text-slate-400">
                    <Clock className="w-3 h-3 text-cyan-400" /> Attendance:
                  </span>
                  <span className="font-mono text-cyan-300 font-bold">
                    {student.attendance > 0 ? `${student.attendance}%` : 'Pending'}
                  </span>
                </div>
                {student.gpa > 0 && (
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="flex items-center gap-1 text-slate-400">
                      <Award className="w-3 h-3 text-emerald-400" /> GPA:
                    </span>
                    <span className="font-mono text-emerald-300 font-bold">
                      {student.gpa.toFixed(1)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
              <a
                href={`mailto:${student.email}`}
                className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-medium transition text-[11px]"
                title={student.email}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email</span>
              </a>

              {student.phone ? (
                <a
                  href={`tel:${student.phone}`}
                  className="text-slate-400 hover:text-white flex items-center gap-1 transition text-[11px]"
                  title={student.phone}
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call</span>
                </a>
              ) : (
                <span className="text-[10px] text-slate-600">BMCE Student</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 bg-[#0c1324] rounded-2xl border border-slate-800 text-slate-400 text-sm">
          No classmates found matching "{searchQuery}".
        </div>
      )}
    </div>
  );
};
