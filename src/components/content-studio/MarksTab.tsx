import React, { useEffect, useMemo, useState } from 'react';
import type {
  AttendanceRecord,
  MarksRecord,
  SemesterScope,
  SeriesCode,
  StudyMaterial,
  User,
} from '../../types';
import { contentService } from '../../services/contentService';
import { useCourseOptions } from './useContentData';

interface MarksTabProps {
  semester: SemesterScope;
  students: User[];
  materials: StudyMaterial[];
  onCountChange?: (count: number) => void;
}

const SERIES_DEFS: Array<{ key: SeriesCode; label: string; max: number }> = [
  { key: 'S1', label: 'Series I', max: 50 },
  { key: 'S2', label: 'Series II', max: 50 },
  { key: 'ASSIGNMENT', label: 'Assignment', max: 25 },
];

type Draft = Record<SeriesCode, string>;

const emptyDraft = (): Draft => ({ S1: '', S2: '', ASSIGNMENT: '' });

export const MarksTab: React.FC<MarksTabProps> = ({
  semester,
  students,
  materials,
  onCountChange,
}) => {
  const courses = useCourseOptions(semester, materials);
  const [courseCode, setCourseCode] = useState('');
  const [records, setRecords] = useState<MarksRecord[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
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
    const unsubscribe = contentService.listenMarks({ semester, courseCode }, setRecords);
    return () => unsubscribe();
  }, [semester, courseCode]);

  useEffect(() => {
    if (semester === 'ALL' || !courseCode) {
      setAttendance([]);
      return;
    }
    const unsubscribe = contentService.listenAttendance({ semester, courseCode }, setAttendance);
    return () => unsubscribe();
  }, [semester, courseCode]);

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

  const marksMap = useMemo(() => {
    const map = new Map<string, MarksRecord>();
    records.forEach(record => map.set(`${record.studentUid}:${record.series}`, record));
    return map;
  }, [records]);

  const attendanceMap = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    attendance.forEach(record => map.set(record.studentUid, record));
    return map;
  }, [attendance]);

  useEffect(() => {
    const next: Record<string, Draft> = {};
    roster.forEach(student => {
      const draft = emptyDraft();
      SERIES_DEFS.forEach(def => {
        const existing = marksMap.get(`${student.id}:${def.key}`);
        draft[def.key] = existing && existing.marks !== undefined ? String(existing.marks) : '';
      });
      next[student.id] = draft;
    });
    setDrafts(next);
  }, [roster, marksMap]);

  const courseName = courses.find(course => course.code === courseCode)?.name ?? courseCode;

  const updateDraft = (uid: string, series: SeriesCode, value: string) => {
    setDrafts(prev => {
      const current = prev[uid] ?? emptyDraft();
      return { ...prev, [uid]: { ...current, [series]: value } };
    });
  };

  const validate = () => {
    const errors: string[] = [];
    let dirty = 0;
    roster.forEach(student => {
      const draft = drafts[student.id];
      if (!draft) return;
      SERIES_DEFS.forEach(def => {
        const raw = draft[def.key].trim();
        if (raw === '') return;
        const value = Number(raw);
        if (!Number.isFinite(value) || value < 0 || value > def.max) {
          errors.push(`${student.studentId || student.id} ${def.label} must be 0-${def.max}`);
        }
        const existing = marksMap.get(`${student.id}:${def.key}`);
        if (!existing || existing.marks !== value) dirty += 1;
      });
    });
    return { errors, dirty };
  };

  const handleValidate = () => {
    setFeedback(null);
    const { errors, dirty } = validate();
    if (errors.length > 0) {
      setError(`${errors[0]}${errors.length > 1 ? ` (+${errors.length - 1} more)` : ''}`);
      return;
    }
    setError(null);
    setFeedback(
      dirty === 0
        ? 'Roster matches the committed marks records.'
        : `${dirty} mark${dirty === 1 ? '' : 's'} ready to commit.`
    );
  };

  const handleCommit = async () => {
    if (semester === 'ALL') {
      setError('Select a specific semester (S1-S8) before committing marks.');
      return;
    }
    if (!courseCode) {
      setError('Choose a course before committing marks.');
      return;
    }
    const { errors } = validate();
    if (errors.length > 0) {
      setError(`${errors[0]}${errors.length > 1 ? ` (+${errors.length - 1} more)` : ''}`);
      return;
    }

    const rows: Parameters<typeof contentService.saveMarksBatch>[0] = [];
    roster.forEach(student => {
      const draft = drafts[student.id];
      if (!draft) return;
      SERIES_DEFS.forEach(def => {
        const raw = draft[def.key].trim();
        if (raw === '') return;
        rows.push({
          id: marksMap.get(`${student.id}:${def.key}`)?.id,
          studentUid: student.id,
          studentId: student.studentId ?? student.id,
          studentName: student.name,
          rollNo: student.rollNo,
          semester,
          deptCode: 'ALL',
          batch: 'ALL',
          courseCode,
          courseName,
          series: def.key,
          marks: Number(raw),
          maxMarks: def.max,
        });
      });
    });

    if (rows.length === 0) {
      setError('No marks entered. Fill at least one series or assignment score.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const written = await contentService.saveMarksBatch(rows);
      setFeedback(`Committed ${written} marks record${written === 1 ? '' : 's'} for ${courseCode}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not commit the marks batch.');
    } finally {
      setBusy(false);
    }
  };

  const { dirty } = validate();

  return (
    <div className="space-y-4">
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

      <div className="flex flex-col gap-3 rounded-xl border border-white/[0.06] bg-surface-container/60 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="space-y-1">
            <label className="font-mono text-[10px] uppercase tracking-wider text-outline">
              Evaluation Subject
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
          <div className="space-y-1">
            <label className="font-mono text-[10px] uppercase tracking-wider text-outline">
              Semester Scope
            </label>
            <div className="rounded border border-white/[0.06] bg-surface-container-lowest px-2.5 py-1.5 font-mono text-[11px] text-on-surface">
              {semester === 'ALL' ? 'Select a semester above' : `S${semester}`}
            </div>
          </div>
          <div className="flex items-center gap-2 pt-4">
            <span className="font-mono text-[10px] uppercase tracking-wider text-outline">
              Attendance benchmark:
            </span>
            <span className="rounded-full border border-tertiary/30 bg-tertiary/15 px-2 py-0.5 font-mono text-[10px] text-tertiary">
              KTU MIN 85.0%
            </span>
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
            {busy ? 'Committing…' : 'Commit Roster Batch'}
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-white/[0.06] bg-surface-container-low shadow-md">
        {semester === 'ALL' ? (
          <div className="flex flex-col items-center gap-2 px-4 py-14 text-center">
            <span className="material-symbols-outlined text-[36px] text-outline">filter_alt</span>
            <p className="text-sm font-semibold text-on-surface">Select a target semester</p>
            <p className="max-w-md text-xs leading-relaxed text-outline">
              Marks are scoped to a specific cohort. Choose S1-S8 from the semester selector above
              to load the evaluation roster.
            </p>
          </div>
        ) : roster.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-14 text-center">
            <span className="material-symbols-outlined text-[36px] text-outline">group_off</span>
            <p className="text-sm font-semibold text-on-surface">No active students in S{semester}</p>
            <p className="max-w-md text-xs leading-relaxed text-outline">
              Once students are approved for this semester, they will appear in the evaluation
              roster.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-surface-container-lowest font-mono text-[10px] uppercase tracking-wider text-outline">
                  <th className="px-3 py-2.5">Roll</th>
                  <th className="px-3 py-2.5">Student</th>
                  {SERIES_DEFS.map(def => (
                    <th key={def.key} className="px-3 py-2.5 text-center">
                      {def.label}
                      <span className="ml-1 text-[9px] text-outline-variant">/{def.max}</span>
                    </th>
                  ))}
                  <th className="px-3 py-2.5 text-center">Total</th>
                  <th className="px-3 py-2.5 text-center">Attendance</th>
                  <th className="px-3 py-2.5 text-right">Flag</th>
                </tr>
              </thead>
              <tbody className="text-xs text-on-surface-variant">
                {roster.map(student => {
                  const draft = drafts[student.id] ?? emptyDraft();
                  const total = SERIES_DEFS.reduce((sum, def) => {
                    const value = Number(draft[def.key]);
                    return Number.isFinite(value) && draft[def.key].trim() !== '' ? sum + value : sum;
                  }, 0);
                  const percentage = attendanceMap.get(student.id)?.percentage;
                  const lowAttendance = percentage !== undefined && percentage < 85;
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
                      {SERIES_DEFS.map(def => (
                        <td key={def.key} className="px-2 py-2 text-center">
                          <input
                            value={draft[def.key]}
                            onChange={event => updateDraft(student.id, def.key, event.target.value)}
                            inputMode="numeric"
                            placeholder="—"
                            className="w-16 rounded border border-white/[0.08] bg-surface-container-lowest px-2 py-1 text-right font-mono text-[11px] text-on-surface placeholder:text-outline focus:border-primary/40 focus:outline-none"
                          />
                        </td>
                      ))}
                      <td className="px-3 py-2 text-center font-mono text-[11px] font-bold text-on-surface">
                        {total}
                      </td>
                      <td className="px-3 py-2 text-center font-mono text-[11px]">
                        {percentage === undefined ? (
                          <span className="text-outline">—</span>
                        ) : (
                          <span className={lowAttendance ? 'text-error' : 'text-tertiary'}>
                            {percentage.toFixed(1)}%
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {lowAttendance ? (
                          <span className="rounded-full border border-error/30 bg-error/10 px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-error">
                            Low att
                          </span>
                        ) : (
                          <span className="font-mono text-[10px] text-outline">—</span>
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

      {semester !== 'ALL' && roster.length > 0 && (
        <p className="font-mono text-[10px] uppercase tracking-wider text-outline">
          {roster.length} student{roster.length === 1 ? '' : 's'} in roster · {dirty} unsaved
          change{dirty === 1 ? '' : 's'} · {courseCode || 'no course selected'}
        </p>
      )}
    </div>
  );
};
