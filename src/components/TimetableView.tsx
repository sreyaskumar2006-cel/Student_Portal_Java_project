import React, { useState } from 'react';
import { TimetableSlot } from '../types';
import { Calendar, Clock, MapPin, User, Info, CheckCircle2 } from 'lucide-react';

interface TimetableViewProps {
  slots: TimetableSlot[];
}

export const TimetableView: React.FC<TimetableViewProps> = ({ slots }) => {
  const [selectedDay, setSelectedDay] = useState<'ALL' | 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI'>('ALL');

  const days: ('MON' | 'TUE' | 'WED' | 'THU' | 'FRI')[] = ['MON', 'TUE', 'WED', 'THU', 'FRI'];
  const dayNames = {
    MON: 'Monday',
    TUE: 'Tuesday',
    WED: 'Wednesday',
    THU: 'Thursday',
    FRI: 'Friday',
  };

  const periods = [
    { index: 1, time: '9:10 - 9:50' },
    { index: 2, time: '9:50 - 10:40' },
    { index: 3, time: '10:40 - 11:30' },
    { index: 4, time: '11:30 - 12:20' },
    { index: 0, time: '12:20 PM - 1:20 PM', isLunch: true },
    { index: 5, time: '1:20 - 2:10' },
    { index: 6, time: '2:10 - 3:00' },
    { index: 7, time: '3:10 - 4:00' },
  ];

  const getSubjectColor = (code: string) => {
    switch (code) {
      case 'TOC':
        return 'bg-cyan-950/70 border-cyan-500/40 text-cyan-300 font-bold';
      case 'DAA':
        return 'bg-blue-950/70 border-blue-500/40 text-blue-300 font-bold';
      case 'DELD':
        return 'bg-purple-950/70 border-purple-500/40 text-purple-300 font-bold';
      case 'OOP':
        return 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300 font-bold';
      case 'MATHS':
        return 'bg-amber-950/70 border-amber-500/40 text-amber-300 font-bold';
      case 'ECONOMICS':
        return 'bg-rose-950/70 border-rose-500/40 text-rose-300 font-bold';
      case 'LAB':
        return 'bg-teal-950/70 border-teal-500/40 text-teal-300 font-bold';
      case 'FREE':
        return 'bg-slate-900/60 border-slate-800 text-slate-500';
      default:
        return 'bg-slate-900 border-slate-800 text-slate-300';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[#0c1324] border border-cyan-900/30 rounded-2xl p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <Calendar className="w-6 h-6 text-cyan-400" />
            <h1 className="text-2xl font-extrabold text-white tracking-tight">Academic Timetable</h1>
            <span className="text-xs bg-cyan-950 text-cyan-400 border border-cyan-800 px-2 py-0.5 rounded font-mono">
              KTU B.Tech Sem 5 CSE
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Official class schedule for Lecture Hall LH-302 • Academic Year 2025–26
          </p>
        </div>

        {/* Day Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-900/80 p-1.5 rounded-xl border border-slate-800">
          <button
            onClick={() => setSelectedDay('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              selectedDay === 'ALL'
                ? 'bg-cyan-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Full Week Grid
          </button>
          {days.map(d => (
            <button
              key={d}
              onClick={() => setSelectedDay(d)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                selectedDay === d
                  ? 'bg-cyan-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      {/* Main Timetable Matrix Matching Appendix B Screenshot 4 */}
      <div className="bg-[#0c1324] border border-cyan-900/30 rounded-2xl shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-cyan-900/40 bg-slate-950/60 text-xs uppercase font-mono tracking-wider text-slate-400">
                <th className="py-3 px-4 w-32 border-r border-slate-800/80">TIME</th>
                {days
                  .filter(d => selectedDay === 'ALL' || selectedDay === d)
                  .map(d => (
                    <th key={d} className="py-3 px-4 text-center font-bold text-slate-200">
                      {d}
                      <span className="block text-[10px] text-slate-500 normal-case font-sans">
                        {dayNames[d]}
                      </span>
                    </th>
                  ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs">
              {periods.map((p, idx) => {
                if (p.isLunch) {
                  return (
                    <tr key="lunch" className="bg-cyan-950/30 border-y border-cyan-800/30">
                      <td className="py-2 px-4 font-mono font-semibold text-cyan-400 text-center border-r border-slate-800/80">
                        {p.time}
                      </td>
                      <td
                        colSpan={selectedDay === 'ALL' ? 5 : 1}
                        className="py-2 text-center text-xs font-black tracking-widest uppercase text-cyan-300"
                      >
                        LUNCH 12:20 PM - 1:20 PM
                      </td>
                    </tr>
                  );
                }

                return (
                  <tr key={idx} className="hover:bg-slate-900/40 transition">
                    <td className="py-3.5 px-4 font-mono font-medium text-slate-300 border-r border-slate-800/80">
                      {p.time}
                    </td>

                    {days
                      .filter(d => selectedDay === 'ALL' || selectedDay === d)
                      .map(d => {
                        const slot = slots.find(
                          s => s.day === d && s.periodIndex === p.index
                        );
                        if (!slot) {
                          return (
                            <td key={d} className="p-2 text-center text-slate-600">
                              -
                            </td>
                          );
                        }

                        const colorClasses = getSubjectColor(slot.subjectCode);

                        return (
                          <td key={d} className="p-2 text-center">
                            <div
                              className={`p-2 rounded-lg border text-xs shadow-sm transition hover:scale-[1.02] cursor-pointer ${colorClasses}`}
                              title={`${slot.subjectName} (${slot.facultyName}) - Room ${slot.room}`}
                            >
                              <div className="font-extrabold tracking-wide">{slot.subjectCode}</div>
                              <div className="text-[10px] opacity-80 truncate max-w-[120px] mx-auto">
                                {slot.room}
                              </div>
                            </div>
                          </td>
                        );
                      })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Legend Footer Matching Appendix B Screenshot 4 */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-950/70 text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-semibold text-slate-300">Course Codes:</span>
            <span><strong className="text-cyan-400">TOC</strong>: Theory of Computation</span>
            <span><strong className="text-blue-400">DAA</strong>: Design & Analysis of Algorithms</span>
            <span><strong className="text-purple-400">DELD</strong>: Digital Electronics</span>
            <span><strong className="text-emerald-400">OOP</strong>: Object Oriented Programming</span>
            <span><strong className="text-amber-400">MATHS</strong>: Discrete Maths</span>
            <span><strong className="text-rose-400">ECONOMICS</strong>: Engineering Economics</span>
            <span><strong className="text-teal-400">LAB</strong>: Algorithms Lab</span>
          </div>

          <div className="font-mono text-cyan-400 text-[10px]">
            Venue: Room LH-302 (CS Block)
          </div>
        </div>
      </div>
    </div>
  );
};
