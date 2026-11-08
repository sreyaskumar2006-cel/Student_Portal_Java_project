import React, { useEffect, useMemo, useState } from 'react';
import type {
  AttendanceRecord,
  AuditLogEntry,
  SemesterScope,
  StudyMaterial,
  User,
} from '../../types';
import { contentService } from '../../services/contentService';
import { useCourseOptions } from './useContentData';

interface AttendanceTabProps {
  semester: SemesterScope;
  students: User[];
  materials: StudyMaterial[];
  onCountChange?: (count: number) => void;
}

interface AttendanceDraft {
  held: string;
  attended: string;
}

const BENCHMARK = 85;

const formatTime = (value: string) => {
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) return value;
  return new Date(parsed).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const actionTone: Record<AuditLogEntry['action'], string> = {
  CREATE: 'border-secondary/30 bg-secondary/10 text-secondary',
  UPDATE: 'border-primary/30 bg-primary/10 text-primary',
  DELETE: 'border-error/30 bg-error/10 text-error',
  PUBLISH: 'border-tertiary/30 bg-tertiary/10 text-tertiary',
  UPLOAD: 'border-tertiary/30 bg-tertiary/10 text-tertiary',
};

export const AttendanceTab: React.FC<AttendanceTabProps> = ({
  semester,
  students,
  materials,
  onCountChange,
}) => {
  const courses = useCourseOptions(semester, materials);
  const [courseCode, setCourseCode] = useState('');
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [audit, setAudit] = useState<AuditLogEntry[]>([]);
  const [drafts, setDrafts] = useState<Record<string, AttendanceDraft>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (courses.length === 0) {
      if (courseCode) setCourseCode('');
      return;
    }
    if (!courses.some(course => course.code === courseCode)) {
      setCourseCode(courses[0].code);
    }
  }, [courses, courseCode]);

  useEffect(() => {
    if (semester === 'ALL' || !courseCode) {
      setRecords([]);
      return;
    }
    const unsubscribe = contentService.listenAttendance({ semester, courseCode }, setRecords);
    return () => unsubscribe();
  }, [semester, courseCode]);

  useEffect(() => {
    const unsubscribe = contentService.listenAuditLogs({ max: 25 }, setAudit);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    onCountChange?.(records.length);
  }, [records.length, onCountChange]);

  const roster = useMemo(() => {
    if (semester === 'ALL') return [];
    return students
      .filter(
        student =>
          student.role === 'STUDENT' &&
          student.status === 'ACTIVE' &&
          student.semester === semester
      )
      .sort((a, b) => (a.rollNo ?? 999) - (b.rollNo ?? 999));
  }, [students, semester]);

  const recordMap = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    records.forEach(record => map.set(record.studentUid, record));
    return map;
  }, [records]);

  useEffect(() => {
    const next: Record<string, AttendanceDraft> = {};
    roster.forEach(student => {
      const existing = recordMap.get(student.id);
      next[student.id] = {
        held: existing ? String(existing.held) : '',
        attended: existing ? String(existing.attended) : '',
      };
    });
    setDrafts(next);
  }, [roster, recordMap]);

  const courseName = courses.find(course => course.code === courseCode)?.name ?? courseCode;

  const updateDraft = (uid: string, field: keyof AttendanceDraft, value: string) => {
    setDrafts(prev => {
      const current = prev[uid] ?? { held: '', attended: '' };
      return { ...prev, [uid]: { ...current, [field]: value } };
    });
  };

  const percentageFor = (studentId: string): number | null => {
    const draft = drafts[studentId];
    if (draft && draft.held.trim() !== '' && draft.attended.trim() !== '') {
      const held = Number(draft.held);
      const attended = Number(draft.attended);
      if (Number.isFinite(held) && Number.isFinite(attended) && held > 0) {
        return Math.round((attended / held) * 1000) / 10;
      }
    }
    return recordMap.get(studentId)?.percentage ?? null;
  };

  const tracked = records.length;
  const trackedAverage =
    tracked > 0
      ? Math.round((records.reduce((sum, record) => sum + record.percentage, 0) / tracked) * 10) / 10
      : null;
  const belowBenchmark = records.filter(record => record.percentage < BENCHMARK).length;

  const validate = () => {
    const errors: string[] = [];
    roster.forEach(student => {
      const draft = drafts[student.id];
      if (!draft) return;
      const { held, attended } = draft;
      if (held.trim() === '' && attended.trim() === '') return;
      const heldValue = Number(held);
      const attendedValue = Number(attended);
      if (
        !Number.isFinite(heldValue) ||
        !Number.isFinite(attendedValue) ||
        heldValue < 0 ||
        attendedValue < 0 ||
        !Number.isInteger(heldValue) ||
        !Number.isInteger(attendedValue)
      ) {
        errors.push(`${student.studentId || student.id}: held and attended must be whole numbers`);
        return;
      }
      if (heldValue === 0) {
        errors.push(`${student.studentId || student.id}: held must be greater than zero`);
        return;
      }
      if (attendedValue > heldValue) {
        errors.push(`${student.studentId || student.id}: attended cannot exceed held`);
      }
    });
    return errors;
  };

  const handleValidate = () => {
    setFeedback(null);
    const errors = validate();
    if (errors.length > 0) {
      setError(`${errors[0]}${errors.length > 1 ? ` (+${errors.length - 1} more)` : ''}`);
      return;
    }
    setError(null);
    setFeedback(`All ${roster.length} roster rows satisfy attendance constraints.`);
  };

  const handleCommit = async () => {
    if (semester === 'ALL') {
      setError('Select a specific semester (S1-S8) before committing attendance.');
      return;
    }
    if (!courseCode) {
      setError('Choose a course before committing attendance.');
      return;
    }
    const errors = validate();
    if (errors.length > 0) {
      setError(`${errors[0]}${errors.length > 1 ? ` (+${errors.length - 1} more)` : ''}`);
      return;
    }

    const rows: Parameters<typeof contentService.saveAttendanceBatch>[0] = [];
    roster.forEach(student => {
      const draft = drafts[student.id];
      if (!draft) return;
      if (draft.held.trim() === '' || draft.attended.trim() === '') return;
      rows.push({
        id: recordMap.get(student.id)?.id,
        studentUid: student.id,
        studentId: student.studentId ?? student.id,
        studentName: student.name,
        semester,
        deptCode: 'ALL',
        batch: 'ALL',
        courseCode,
        courseName,
        held: Number(draft.held),
        attended: Number(draft.attended),
      });
    });

    if (rows.length === 0) {
      setError('No attendance entered. Fill held and attended classes for at least one student.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const written = await contentService.saveAttendanceBatch(rows);
      setFeedback(
        `Committed ${written} attendance record${written === 1 ? '' : 's'} for ${courseCode}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not commit the attendance batch.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {(feedback || error) && (
        <div
          className={`rounded-lg border px-3 py-2 text-xs ${
            error
              ? 'border-error/30 bg-error/10 text-error'
              : 'border-tertiary/30 bg-tertiary/10 text-tertiary'
          }`}
        >
          {error || feedback}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/[0.06] bg-surface-container p-3">
          <span className="font-mono text-[10px] uppercase tracking-wider text-outline">
            Records tracked
          </span>
          <div className="mt-1 font-mono text-xl font-bold text-primary">{tracked}</div>
          <span className="font-mono text-[10px] text-outline">{courseCode || 'no course'}</span>
        </div>
        <div className="rounded-xl border border-white/[0.06] bg-surface-container p-3">
          <span className="font-mono text-[10px] uppercase tracking-wider text-outline">
            Average compliance
          </span>
          <div className="mt-1 font-mono text-xl font-bold text-tertiary">
            {trackedAverage === null ? '—' : `${trackedAverage.toFixed(1)}%`}
          </div>
          <span className="font-mono text-[10px] text-outline">Benchmark {BENCHMARK}%</span>
        </div>
        <div className="rounded-xl border border-white/[0.06] bg-surface-container p-3">
          <span className="font-mono text-[10px] uppercase tracking-wider text-outline">
            Below benchmark
          </span>
          <div className={`mt-1 font-mono text-xl font-bold ${belowBenchmark > 0 ? 'text-error' : 'text-on-surface'}`}>
            {belowBenchmark}
          </div>
          <span className="font-mono text-[10px] text-outline">Students needing review</span>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-white/[0.06] bg-surface-container/60 p-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <label className="font-mono text-[10px] uppercase tracking-wider text-outline">
              Attendance Subject
            </label>
            <select
              value={courseCode}
              onChange={event => setCourseCode(event.target.value)}
              disabled={courses.length === 0}
              className="min-w-[240px] rounded border border-white/[0.06] bg-surface-container-lowest px-2.5 py-1.5 font-mono text-[11px] text-on-surface focus:border-primary/40 focus:outline-none disabled:opacity-60"
            >
              {courses.length === 0 && <option value="">No courses mapped yet</option>}
              {courses.map(course => (
                <option key={course.code} value={course.code}>
                  {course.code} · {course.name}
                </option>
              ))}
            </select>
          </div>
          <div className="rounded border border-white/[0.06] bg-surface-container-lowest px-2.5 py-1.5 font-mono text-[11px] text-on-surface">
            {semester === 'ALL' ? 'Select a semester above' : `S${semester}`}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleValidate}
            className="rounded border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-xs font-semibold text-on-surface transition hover:bg-white/[0.08]"
          >
            Validate Constraints
          </button>
          <button
            type="button"
            onClick={handleCommit}
            disabled={busy || semester === 'ALL' || roster.length === 0}
            className="flex items-center gap-1.5 rounded bg-primary-container px-3.5 py-2 text-xs font-bold text-on-primary-container transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[16px]">save</span>
            {busy ? 'Committing…' : 'Commit Register'}
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-white/[0.06] bg-surface-container-low shadow-md">
        {semester === 'ALL' ? (
          <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
            <span className="material-symbols-outlined text-[36px] text-outline">filter_alt</span>
            <p className="text-sm font-semibold text-on-surface">Select a target semester</p>
            <p className="max-w-md text-xs leading-relaxed text-outline">
              Attendance registers are scoped to a cohort. Choose S1-S8 above to load the roster.
            </p>
          </div>
        ) : roster.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
            <span className="material-symbols-outlined text-[36px] text-outline">group_off</span>
            <p className="text-sm font-semibold text-on-surface">No active students in S{semester}</p>
            <p className="max-w-md text-xs leading-relaxed text-outline">
              Approved students for this semester will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-surface-container-lowest font-mono text-[10px] uppercase tracking-wider text-outline">
                  <th className="px-3 py-2.5">Roll</th>
                  <th className="px-3 py-2.5">Student</th>
                  <th className="px-3 py-2.5 text-center">Held</th>
                  <th className="px-3 py-2.5 text-center">Attended</th>
                  <th className="px-3 py-2.5 text-center">Percentage</th>
                  <th className="px-3 py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="text-xs text-on-surface-variant">
                {roster.map(student => {
                  const draft = drafts[student.id] ?? { held: '', attended: '' };
                  const percentage = percentageFor(student.id);
                  const low = percentage !== null && percentage < BENCHMARK;
                  return (
                    <tr
                      key={student.id}
                      className="border-t border-white/[0.04] hover:bg-white/[0.02]"
                    >
                      <td className="px-3 py-2 font-mono text-[11px] text-outline">
                        {String(student.rollNo ?? '—').padStart(2, '0')}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex flex-col">
                          <span className="font-medium text-on-surface">{student.name}</span>
                          <span className="font-mono text-[10px] text-outline">
                            {student.studentId || student.email}
                          </span>
                        </div>
                      </td>
                      <td className="px-2 py-2 text-center">
                        <input
                          value={draft.held}
                          onChange={event => updateDraft(student.id, 'held', event.target.value)}
                          inputMode="numeric"
                          placeholder="—"
                          className="w-16 rounded border border-white/[0.08] bg-surface-container-lowest px-2 py-1 text-right font-mono text-[11px] text-on-surface placeholder:text-outline focus:border-primary/40 focus:outline-none"
                        />
                      </td>
                      <td className="px-2 py-2 text-center">
                        <input
                          value={draft.attended}
                          onChange={event =>
                            updateDraft(student.id, 'attended', event.target.value)
                          }
                          inputMode="numeric"
                          placeholder="—"
                          className="w-16 rounded border border-white/[0.08] bg-surface-container-lowest px-2 py-1 text-right font-mono text-[11px] text-on-surface placeholder:text-outline focus:border-primary/40 focus:outline-none"
                        />
                      </td>
                      <td className="px-3 py-2 text-center font-mono text-[11px]">
                        {percentage === null ? (
                          <span className="text-outline">—</span>
                        ) : (
                          <span className={low ? 'text-error' : 'text-tertiary'}>
                            {percentage.toFixed(1)}%
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {low ? (
                          <span className="rounded-full border border-error/30 bg-error/10 px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-error">
                            Condone
                          </span>
                        ) : percentage === null ? (
                          <span className="font-mono text-[10px] text-outline">—</span>
                        ) : (
                          <span className="rounded-full border border-tertiary/30 bg-tertiary/10 px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-tertiary">
                            Compliant
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
          <div>
            <h3 className="text-sm font-bold text-on-surface">Administrator Audit Trail</h3>
            <p className="text-xs text-on-surface-variant">
              Every content mutation recorded by the studio is appended here.
            </p>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-wider text-outline">
            {audit.length} event{audit.length === 1 ? '' : 's'}
          </span>
        </div>

        {audit.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-white/[0.06] bg-surface-container-lowest/40 px-4 py-8 text-center">
            <span className="material-symbols-outlined text-[28px] text-outline">history</span>
            <p className="text-xs text-outline">
              No audit entries yet. Committed uploads, announcements and roster changes will be
              logged here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-white/[0.06] bg-surface-container-low">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-surface-container-lowest font-mono text-[10px] uppercase tracking-wider text-outline">
                  <th className="px-3 py-2">Actor</th>
                  <th className="px-3 py-2">Action</th>
                  <th className="px-3 py-2">Target</th>
                  <th className="px-3 py-2">Summary</th>
                  <th className="px-3 py-2 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="text-xs text-on-surface-variant">
                {audit.map(entry => (
                  <tr key={entry.id} className="border-t border-white/[0.04]">
                    <td className="px-3 py-2">
                      <div className="flex flex-col">
                        <span className="text-on-surface">{entry.actorName}</span>
                        <span className="font-mono text-[10px] text-outline">
                          {entry.actorUid}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 font-mono text-[9px] font-bold uppercase ${actionTone[entry.action]}`}
                      >
                        {entry.action}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono text-[10px] text-secondary">
                      {entry.targetCollection}/{entry.targetId}
                    </td>
                    <td className="px-3 py-2 text-on-surface-variant">{entry.summary}</td>
                    <td className="px-3 py-2 text-right font-mono text-[10px] text-outline">
                      {formatTime(entry.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
