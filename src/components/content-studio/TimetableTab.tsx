import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import type { SemesterScope, TimetableSlot } from '../../types';
import { contentService } from '../../services/contentService';

interface TimetableTabProps {
  semester: SemesterScope;
  onCountChange?: (count: number) => void;
}

const DAYS: Array<{ key: TimetableSlot['day']; label: string }> = [
  { key: 'MON', label: 'MON' },
  { key: 'TUE', label: 'TUE' },
  { key: 'WED', label: 'WED' },
  { key: 'THU', label: 'THU' },
  { key: 'FRI', label: 'FRI' },
];

const PERIODS = [
  { index: 1, start: '09:00', end: '09:50' },
  { index: 2, start: '09:50', end: '10:40' },
  { index: 3, start: '10:50', end: '11:40' },
  { index: 4, start: '11:40', end: '12:30' },
  { index: 5, start: '13:30', end: '14:20' },
  { index: 6, start: '14:20', end: '15:10' },
];

const semesterText = (value: SemesterScope) =>
  value === 'ALL' ? 'All Semesters' : `S${value}`;

const slotKey = (day: string, periodIndex: number) => `${day}-${periodIndex}`;

interface EditorState {
  day: TimetableSlot['day'];
  periodIndex: number;
  slot?: TimetableSlot;
}

const emptyForm = () => ({
  subjectCode: '',
  subjectName: '',
  facultyName: '',
  room: '',
  isLab: false,
});

export const TimetableTab: React.FC<TimetableTabProps> = ({ semester, onCountChange }) => {
  const [slots, setSlots] = useState<TimetableSlot[]>([]);
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [form, setForm] = useState(emptyForm());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = contentService.listenTimetable(
      { semester, deptCode: 'ALL', batch: 'ALL' },
      setSlots
    );
    return () => unsubscribe();
  }, [semester]);

  useEffect(() => {
    onCountChange?.(slots.length);
  }, [slots.length, onCountChange]);

  const slotMap = useMemo(() => {
    const map = new Map<string, TimetableSlot>();
    slots.forEach(slot => map.set(slotKey(slot.day, slot.periodIndex), slot));
    return map;
  }, [slots]);

  const openEditor = (day: TimetableSlot['day'], periodIndex: number) => {
    const existing = slotMap.get(slotKey(day, periodIndex));
    setEditor({ day, periodIndex, slot: existing });
    setForm(
      existing
        ? {
            subjectCode: existing.subjectCode ?? '',
            subjectName: existing.subjectName ?? '',
            facultyName: existing.facultyName ?? '',
            room: existing.room ?? '',
            isLab: Boolean(existing.isLab),
          }
        : emptyForm()
    );
    setError(null);
    setFeedback(null);
  };

  const openNewSlot = () => {
    for (const day of DAYS) {
      for (const period of PERIODS) {
        if (!slotMap.has(slotKey(day.key, period.index))) {
          openEditor(day.key, period.index);
          return;
        }
      }
    }
    openEditor('MON', 1);
  };

  const handleEditorDayPeriodChange = (day: TimetableSlot['day'], periodIndex: number) => {
    const existing = slotMap.get(slotKey(day, periodIndex));
    setEditor({ day, periodIndex, slot: existing });
    if (existing) {
      setForm({
        subjectCode: existing.subjectCode ?? '',
        subjectName: existing.subjectName ?? '',
        facultyName: existing.facultyName ?? '',
        room: existing.room ?? '',
        isLab: Boolean(existing.isLab),
      });
    }
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editor) return;
    if (!form.subjectCode.trim() || !form.subjectName.trim()) {
      setError('Subject code and subject name are required.');
      return;
    }
    const period = PERIODS.find(item => item.index === editor.periodIndex) ?? PERIODS[0];
    setBusy(true);
    setError(null);
    try {
      await contentService.upsertSlot({
        id: editor.slot?.id ?? '',
        day: editor.day,
        periodIndex: editor.periodIndex,
        startTime: period.start,
        endTime: period.end,
        time: `${period.start} - ${period.end}`,
        subjectCode: form.subjectCode.trim().toUpperCase(),
        subjectName: form.subjectName.trim(),
        facultyName: form.facultyName.trim(),
        room: form.room.trim(),
        isLab: form.isLab,
        semester,
        deptCode: 'ALL',
        batch: 'ALL',
      });
      setFeedback(`Saved ${editor.day} P${editor.periodIndex} ${form.subjectCode.toUpperCase()}.`);
      setEditor(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the slot.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!editor?.slot) return;
    if (!window.confirm(`Remove ${editor.day} P${editor.periodIndex} ${editor.slot.subjectCode}?`)) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await contentService.deleteSlot(editor.slot.id);
      setFeedback(`Removed ${editor.day} P${editor.periodIndex}.`);
      setEditor(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the slot.');
    } finally {
      setBusy(false);
    }
  };

  const exportGrid = () => {
    const header = ['Day', 'Period', 'Start', 'End', 'Code', 'Subject', 'Faculty', 'Room', 'Lab'];
    const rows = [...slots]
      .sort((a, b) =>
        a.day === b.day ? a.periodIndex - b.periodIndex : a.day.localeCompare(b.day)
      )
      .map(slot => [
        slot.day,
        `P${slot.periodIndex}`,
        slot.startTime ?? '',
        slot.endTime ?? '',
        slot.subjectCode,
        slot.subjectName,
        slot.facultyName,
        slot.room,
        slot.isLab ? 'YES' : 'NO',
      ]);
    const csv = [header, ...rows]
      .map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(','))
      .join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `bmce-timetable-${String(semester).toLowerCase()}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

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

      <div className="flex flex-col gap-3 rounded-xl border border-white/[0.06] bg-surface-container/60 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-on-surface">
              Interactive Weekly Grid Orchestrator
            </h3>
            <span className="rounded border border-primary/25 bg-primary/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-primary">
              {semesterText(semester)} · All Departments
            </span>
          </div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-outline">
            Slot configuration: 6 periods / day · 50 min micro-cycles
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openNewSlot}
            className="flex items-center gap-1.5 rounded bg-primary-container px-3 py-1.5 text-xs font-semibold text-on-primary-container transition hover:brightness-110"
          >
            <span className="material-symbols-outlined text-[16px]">add_circle</span>
            Add Period Slot
          </button>
          <button
            type="button"
            onClick={exportGrid}
            className="flex items-center gap-1.5 rounded border border-white/[0.08] bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-on-surface transition hover:bg-white/[0.08]"
          >
            <span className="material-symbols-outlined text-[16px]">file_download</span>
            Export Grid
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-white/[0.06] bg-surface-container-low shadow-md">
        <div className="min-w-[920px] space-y-1 p-3">
          <div className="grid grid-cols-7 gap-1 font-mono text-[10px] uppercase tracking-wider text-outline">
            <div className="rounded bg-surface-container-lowest px-3 py-2 text-left">
              Day / Period
            </div>
            {PERIODS.map(period => (
              <div key={period.index} className="rounded bg-surface-container-lowest px-2 py-2 text-center">
                P{period.index} ({period.start} - {period.end})
              </div>
            ))}
          </div>

          {DAYS.map(day => (
            <div key={day.key} className="grid grid-cols-7 gap-1">
              <div className="flex items-center rounded bg-surface-container-lowest px-3 font-mono text-[11px] font-bold text-on-surface-variant">
                {day.label}
              </div>
              {PERIODS.map(period => {
                const slot = slotMap.get(slotKey(day.key, period.index));
                return (
                  <button
                    key={period.index}
                    type="button"
                    onClick={() => openEditor(day.key, period.index)}
                    className={`group flex min-h-[78px] flex-col justify-between rounded border p-2 text-left transition ${
                      slot
                        ? 'border-primary/20 bg-primary/[0.06] hover:border-primary/50'
                        : 'border-dashed border-white/[0.08] bg-white/[0.01] hover:border-primary/40 hover:bg-primary/[0.03]'
                    }`}
                  >
                    {slot ? (
                      <>
                        <div className="flex items-start justify-between gap-1">
                          <span className="font-mono text-[10px] font-bold text-secondary">
                            {slot.subjectCode}
                          </span>
                          {slot.isLab && (
                            <span className="rounded bg-tertiary/15 px-1 py-0.5 font-mono text-[8px] uppercase text-tertiary">
                              Lab
                            </span>
                          )}
                        </div>
                        <div className="line-clamp-2 text-[11px] font-semibold leading-snug text-on-surface">
                          {slot.subjectName}
                        </div>
                        <div className="font-mono text-[9px] uppercase tracking-wider text-outline">
                          {slot.facultyName || 'Faculty TBA'}
                          {slot.room ? ` · ${slot.room}` : ''}
                        </div>
                      </>
                    ) : (
                      <span className="m-auto flex flex-col items-center gap-1 font-mono text-[9px] uppercase tracking-wider text-outline opacity-60 group-hover:opacity-100">
                        <span className="material-symbols-outlined text-[16px]">add</span>
                        Add slot
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <p className="font-mono text-[10px] uppercase tracking-wider text-outline">
        {slots.length} slot{slots.length === 1 ? '' : 's'} configured · click any cell to edit
      </p>

      {editor && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-container-lowest/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg space-y-3 rounded-xl border border-white/[0.08] bg-surface-container-low p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-bold text-on-surface">
                  {editor.slot ? 'Edit Timetable Slot' : 'Add Timetable Slot'}
                </h3>
                <p className="font-mono text-[10px] uppercase tracking-wider text-outline">
                  {semesterText(semester)} · All Departments
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditor(null)}
                className="rounded p-1 text-outline transition hover:text-on-surface"
                aria-label="Close slot editor"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-mono text-[10px] uppercase tracking-wider text-outline">
                  Day
                </label>
                <select
                  value={editor.day}
                  onChange={event =>
                    handleEditorDayPeriodChange(
                      event.target.value as TimetableSlot['day'],
                      editor.periodIndex
                    )
                  }
                  className="w-full rounded border border-white/[0.06] bg-surface-container-lowest px-2.5 py-2 font-mono text-[11px] text-on-surface focus:border-primary/40 focus:outline-none"
                >
                  {DAYS.map(day => (
                    <option key={day.key} value={day.key}>
                      {day.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-mono text-[10px] uppercase tracking-wider text-outline">
                  Period
                </label>
                <select
                  value={editor.periodIndex}
                  onChange={event =>
                    handleEditorDayPeriodChange(editor.day, Number(event.target.value))
                  }
                  className="w-full rounded border border-white/[0.06] bg-surface-container-lowest px-2.5 py-2 font-mono text-[11px] text-on-surface focus:border-primary/40 focus:outline-none"
                >
                  {PERIODS.map(period => (
                    <option key={period.index} value={period.index}>
                      P{period.index} ({period.start} - {period.end})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-mono text-[10px] uppercase tracking-wider text-outline">
                  Subject Code
                </label>
                <input
                  value={form.subjectCode}
                  onChange={event => setForm(prev => ({ ...prev, subjectCode: event.target.value }))}
                  placeholder="CST202"
                  className="w-full rounded border border-white/[0.06] bg-surface-container-lowest px-2.5 py-2 font-mono text-[11px] uppercase text-on-surface placeholder:text-outline focus:border-primary/40 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="font-mono text-[10px] uppercase tracking-wider text-outline">
                  Room
                </label>
                <input
                  value={form.room}
                  onChange={event => setForm(prev => ({ ...prev, room: event.target.value }))}
                  placeholder="LH-302"
                  className="w-full rounded border border-white/[0.06] bg-surface-container-lowest px-2.5 py-2 font-mono text-[11px] text-on-surface placeholder:text-outline focus:border-primary/40 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-mono text-[10px] uppercase tracking-wider text-outline">
                Subject Name
              </label>
              <input
                value={form.subjectName}
                onChange={event => setForm(prev => ({ ...prev, subjectName: event.target.value }))}
                placeholder="Operating Systems"
                className="w-full rounded border border-white/[0.06] bg-surface-container-lowest px-2.5 py-2 text-xs text-on-surface placeholder:text-outline focus:border-primary/40 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="font-mono text-[10px] uppercase tracking-wider text-outline">
                Faculty
              </label>
              <input
                value={form.facultyName}
                onChange={event => setForm(prev => ({ ...prev, facultyName: event.target.value }))}
                placeholder="Dr. Anitha R."
                className="w-full rounded border border-white/[0.06] bg-surface-container-lowest px-2.5 py-2 text-xs text-on-surface placeholder:text-outline focus:border-primary/40 focus:outline-none"
              />
            </div>

            <label className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-on-surface-variant">
              <input
                type="checkbox"
                checked={form.isLab}
                onChange={event => setForm(prev => ({ ...prev, isLab: event.target.checked }))}
                className="h-3.5 w-3.5 accent-[#4cd7f6]"
              />
              Laboratory session
            </label>

            <div className="flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
              {editor.slot ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDelete}
                  className="rounded border border-error/25 bg-error/10 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-error transition hover:bg-error/20 disabled:opacity-50"
                >
                  Delete Slot
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditor(null)}
                  className="rounded border border-white/[0.08] bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-on-surface transition hover:bg-white/[0.08]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded bg-primary-container px-3.5 py-1.5 text-xs font-bold text-on-primary-container transition hover:brightness-110 disabled:opacity-50"
                >
                  {busy ? 'Saving…' : 'Save Slot'}
                </button>
              </div>
            </div>
          </form>
        </div>,
        document.body
      )}
    </div>
  );
};
