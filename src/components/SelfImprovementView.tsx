import React, { useState } from 'react';
import { AcademicRecommendation, AcademicRecord } from '../types';
import { api } from '../api';
import {
  Sparkles,
  CheckCircle2,
  Circle,
  TrendingUp,
  Target,
  Brain,
  Code2,
  BookOpen,
  ArrowRight,
  Flame,
} from 'lucide-react';

interface SelfImprovementViewProps {
  recommendations: AcademicRecommendation[];
  academic: AcademicRecord;
  onRefreshRecs: () => void;
}

export const SelfImprovementView: React.FC<SelfImprovementViewProps> = ({
  recommendations,
  academic,
  onRefreshRecs,
}) => {
  const [targetCgpa, setTargetCgpa] = useState<number>(9.0);
  const [calcResult, setCalcResult] = useState<number | null>(null);

  const handleToggle = async (id: string) => {
    try {
      await api.toggleRecommendation(id);
      onRefreshRecs();
    } catch (err) {
      console.error(err);
    }
  };

  const calculateRequiredSgpa = () => {
    // Current GPA is across Sem 1-4 (4 semesters = 4 units)
    // Target is over 8 semesters total
    // Required avg in remaining 4 semesters: (target * 8 - current * 4) / 4
    const currentTotal = academic.gpa * 4;
    const requiredTotal = targetCgpa * 8;
    const requiredRemainingAvg = (requiredTotal - currentTotal) / 4;
    setCalcResult(Math.min(10, Math.max(0, requiredRemainingAvg)));
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-[#0c1324] border border-cyan-900/30 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-6 h-6 text-cyan-400" />
            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              Self-Improvement & Academic Growth
            </h1>
            <span className="text-xs bg-cyan-950 text-cyan-400 border border-cyan-800 px-2 py-0.5 rounded font-mono">
              Smart Guidance Engine
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Personalized academic suggestions, weak-area remediation, study milestone tracking, and placement skill roadmaps.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-900/80 px-3 py-2 rounded-xl border border-slate-800 text-xs">
          <Flame className="w-4 h-4 text-amber-400" />
          <span className="text-slate-300">Milestone Progress:</span>
          <span className="font-mono text-cyan-300 font-bold">
            {recommendations.filter(r => r.completed).length}/{recommendations.length} Completed
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Personalized Academic Recommendations (2 Cols) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-[#0c1324] border border-cyan-900/30 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Brain className="w-5 h-5 text-cyan-400" />
                <span>Personalized Recommendations for Sreyas</span>
              </h2>
              <span className="text-xs text-slate-400">Semester 5 B.Tech</span>
            </div>

            <div className="space-y-3">
              {recommendations.map(rec => (
                <div
                  key={rec.id}
                  onClick={() => handleToggle(rec.id)}
                  className={`p-4 rounded-xl border transition cursor-pointer flex items-start gap-3.5 ${
                    rec.completed
                      ? 'bg-slate-900/40 border-slate-800/80 opacity-75'
                      : 'bg-slate-900/80 border-cyan-900/40 hover:border-cyan-500/50 shadow-md'
                  }`}
                >
                  <button className="mt-0.5 text-cyan-400 shrink-0">
                    {rec.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-500 hover:text-cyan-400" />
                    )}
                  </button>

                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
                          rec.priority === 'HIGH'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                            : rec.priority === 'MEDIUM'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        }`}
                      >
                        {rec.priority} Priority
                      </span>
                      <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-mono">
                        {rec.category}
                      </span>
                      {rec.relatedSubject && (
                        <span className="text-[10px] text-cyan-400 font-mono">
                          [{rec.relatedSubject}]
                        </span>
                      )}
                    </div>

                    <h3
                      className={`text-sm font-bold ${
                        rec.completed ? 'text-slate-400 line-through' : 'text-slate-100'
                      }`}
                    >
                      {rec.title}
                    </h3>

                    <p className="text-xs text-slate-400 leading-relaxed">
                      {rec.description}
                    </p>

                    <div className="pt-1.5 flex items-center gap-1.5 text-xs text-cyan-300 font-medium">
                      <ArrowRight className="w-3.5 h-3.5" />
                      <span>Suggested Action: {rec.suggestedAction}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Core Placement & Engineering Skill Roadmap */}
          <div className="bg-[#0c1324] border border-cyan-900/30 rounded-2xl p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Code2 className="w-5 h-5 text-cyan-400" />
              <span>KTU CSE Career & Placement Readiness Matrix</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="bg-slate-900/70 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
                <div className="font-bold text-cyan-300">Data Structures & Algo</div>
                <div className="text-[11px] text-slate-400">Graphs, Trees, DP, KTU CSL331 Lab</div>
                <div className="text-[10px] text-emerald-400 font-semibold">● 85% Prepared</div>
              </div>
              <div className="bg-slate-900/70 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
                <div className="font-bold text-cyan-300">Full-Stack Architecture</div>
                <div className="text-[11px] text-slate-400">Node/Express, Spring Boot, React, SQL</div>
                <div className="text-[10px] text-emerald-400 font-semibold">● 90% Completed</div>
              </div>
              <div className="bg-slate-900/70 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
                <div className="font-bold text-cyan-300">System Design & Cloud</div>
                <div className="text-[11px] text-slate-400">Docker, Microservices, REST API Security</div>
                <div className="text-[10px] text-amber-400 font-semibold">● In Progress</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: CGPA Target Planner & Study Goals */}
        <div className="space-y-6">
          <div className="bg-[#0c1324] border border-cyan-900/30 rounded-2xl p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Target className="w-5 h-5 text-cyan-400" />
              <span>CGPA Goal Calculator</span>
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Calculate the required average SGPA across upcoming semesters (Sem 5 to 8) to reach your target university degree honors.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Current CGPA (Sem 1-4)</label>
                <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 font-mono text-cyan-300 font-bold">
                  {academic.gpa.toFixed(2)} / 10.0
                </div>
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-semibold">
                  Target Graduation CGPA (e.g. 9.0)
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="8.0"
                  max="10.0"
                  value={targetCgpa}
                  onChange={e => setTargetCgpa(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-cyan-400"
                />
              </div>

              <button
                onClick={calculateRequiredSgpa}
                className="w-full py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl transition shadow-md shadow-cyan-500/20"
              >
                Compute Target SGPA
              </button>

              {calcResult !== null && (
                <div className="p-3.5 bg-cyan-950/40 border border-cyan-500/40 rounded-xl text-center space-y-1">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">
                    Required Average SGPA in Sem 5, 6, 7 & 8:
                  </span>
                  <span className="text-2xl font-black text-cyan-300 font-mono">
                    {calcResult > 10 ? 'Mathematically impossible (>10.0)' : calcResult.toFixed(2)}
                  </span>
                  <div className="text-[11px] text-emerald-400 font-medium">
                    {calcResult <= 9.0
                      ? '✓ Very achievable with current attendance & internal track record.'
                      : 'Requires continuous A+ and S grades in major theory subjects.'}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-[#0c1324] border border-slate-800 rounded-2xl p-5 text-xs space-y-3">
            <h4 className="font-bold text-slate-200">KTU Honor Rules:</h4>
            <div className="text-slate-400 text-[11px] space-y-1">
              <div>• B.Tech Honours: CGPA ≥ 8.5 with 0 historic backlogs.</div>
              <div>• First Class with Distinction: CGPA ≥ 8.0</div>
              <div>• Minimum Attendance: 75% per course (85% for college internals).</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
