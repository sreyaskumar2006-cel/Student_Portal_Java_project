import React, { useMemo, useState } from 'react';
import type {
  Announcement,
  AnnouncementType,
  BatchScope,
  DeptCode,
  SemesterScope,
} from '../../types';
import { contentService } from '../../services/contentService';

interface AnnouncementsTabProps {
  semester: SemesterScope;
  announcements: Announcement[];
}

const TYPE_META: Record<AnnouncementType, { label: string; icon: string; tone: string }> = {
  EXAM_DIRECTIVE: { label: 'Exam Directive', icon: 'event', tone: 'text-primary' },
  FEE_NOTICE: { label: 'Fee Notice', icon: 'payments', tone: 'text-amber-300' },
  GENERAL: { label: 'General', icon: 'campaign', tone: 'text-on-surface-variant' },
  HOLIDAY: { label: 'Holiday', icon: 'celebration', tone: 'text-tertiary' },
  PLACEMENT: { label: 'Placement', icon: 'work', tone: 'text-secondary' },
};

const DEPT_OPTIONS: DeptCode[] = ['ALL', 'CSE', 'AIDS', 'ECE', 'EEE', 'ME', 'CE'];
const BATCH_OPTIONS: BatchScope[] = ['ALL', 'ALPHA', 'BETA'];

const semesterText = (value: SemesterScope) => (value === 'ALL' ? 'All Semesters' : `S${value}`);

const formatDate = (value: string) => {
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) return value;
  return new Date(parsed).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const statusTone: Record<Announcement['status'], string> = {
  PUBLISHED: 'border-tertiary/30 bg-tertiary/10 text-tertiary',
  SCHEDULED: 'border-secondary/30 bg-secondary/10 text-secondary',
  DRAFT: 'border-white/10 bg-white/[0.04] text-outline',
};

export const AnnouncementsTab: React.FC<AnnouncementsTabProps> = ({
  semester,
  announcements,
}) => {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [type, setType] = useState<AnnouncementType>('GENERAL');
  const [priority, setPriority] = useState<'HIGH' | 'NORMAL'>('NORMAL');
  const [pinned, setPinned] = useState(false);
  const [deptCode, setDeptCode] = useState<DeptCode>('ALL');
  const [batch, setBatch] = useState<BatchScope>('ALL');
  const [mode, setMode] = useState<'now' | 'schedule'>('now');
  const [publishAt, setPublishAt] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const previewBody = body.trim() || 'Announcement body preview will appear here as you type.';
  const previewTitle = title.trim() || 'Untitled announcement';
  const meta = TYPE_META[type];

  const scopeLabel = useMemo(() => {
    const parts = [semesterText(semester)];
    if (deptCode !== 'ALL') parts.push(deptCode);
    if (batch !== 'ALL') parts.push(`Batch ${batch}`);
    if (deptCode === 'ALL' && batch === 'ALL') parts.push('All Departments');
    return parts.join(' · ');
  }, [semester, deptCode, batch]);

  const resetForm = () => {
    setTitle('');
    setBody('');
    setType('GENERAL');
    setPriority('NORMAL');
    setPinned(false);
    setDeptCode('ALL');
    setBatch('ALL');
    setMode('now');
    setPublishAt('');
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setFeedback(null);

    if (!title.trim() || !body.trim()) {
      setError('Title and announcement body are required.');
      return;
    }
    if (mode === 'schedule') {
      const when = Date.parse(publishAt);
      if (Number.isNaN(when)) {
        setError('Choose a valid publish date and time.');
        return;
      }
      if (when <= Date.now()) {
        setError('Scheduled publish time must be in the future.');
        return;
      }
    }

    setBusy(true);
    try {
      await contentService.saveAnnouncement({
        title: title.trim(),
        body: body.trim(),
        type,
        priority,
        pinned,
        semester,
        deptCode,
        batch,
        status: mode === 'now' ? 'PUBLISHED' : 'SCHEDULED',
        publishAt: mode === 'now' ? new Date().toISOString() : new Date(publishAt).toISOString(),
        publishNow: mode === 'now',
      });
      setFeedback(
        mode === 'now'
          ? 'Announcement published to the selected cohort.'
          : `Announcement scheduled for ${formatDate(publishAt)}.`
      );
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the announcement.');
    } finally {
      setBusy(false);
    }
  };

  const handlePublishNow = async (item: Announcement) => {
    setBusy(true);
    setError(null);
    try {
      await contentService.saveAnnouncement({ ...item, publishNow: true });
      setFeedback(`Published "${item.title}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not publish the announcement.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (item: Announcement) => {
    if (!window.confirm(`Delete "${item.title}"? This cannot be undone.`)) return;
    setBusy(true);
    setError(null);
    try {
      await contentService.deleteAnnouncement(item.id);
      setFeedback(`Deleted "${item.title}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the announcement.');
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

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.15fr_1fr]">
        {/* Composer */}
        <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-white/[0.06] bg-surface-container-lowest/60 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-on-surface">Compose Announcement</h3>
            <span className="font-mono text-[10px] uppercase tracking-wider text-outline">
              {semesterText(semester)}
            </span>
          </div>

          <div className="space-y-1">
            <label className="font-mono text-[10px] uppercase tracking-wider text-outline">
              Title
            </label>
            <input
              value={title}
              onChange={event => setTitle(event.target.value)}
              maxLength={140}
              placeholder="e.g. S4 Series Assessment-II schedule released"
              className="w-full rounded border border-white/[0.06] bg-surface-container-lowest px-3 py-2 text-xs text-on-surface placeholder:text-outline focus:border-primary/40 focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="font-mono text-[10px] uppercase tracking-wider text-outline">
              Classification
            </label>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(TYPE_META) as AnnouncementType[]).map(option => {
                const active = type === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setType(option)}
                    className={`flex items-center gap-1.5 rounded border px-2.5 py-1.5 font-mono text-[10px] transition ${
                      active
                        ? 'border-primary/40 bg-primary/15 text-primary'
                        : 'border-white/[0.06] bg-white/[0.03] text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[14px]">
                      {TYPE_META[option].icon}
                    </span>
                    {TYPE_META[option].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-mono text-[10px] uppercase tracking-wider text-outline">
                Department
              </label>
              <select
                value={deptCode}
                onChange={event => setDeptCode(event.target.value as DeptCode)}
                className="w-full rounded border border-white/[0.06] bg-surface-container-lowest px-2.5 py-2 font-mono text-[11px] text-on-surface focus:border-primary/40 focus:outline-none"
              >
                {DEPT_OPTIONS.map(option => (
                  <option key={option} value={option}>
                    {option === 'ALL' ? 'All Departments' : option}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="font-mono text-[10px] uppercase tracking-wider text-outline">
                Batch Scope
              </label>
              <select
                value={batch}
                onChange={event => setBatch(event.target.value as BatchScope)}
                className="w-full rounded border border-white/[0.06] bg-surface-container-lowest px-2.5 py-2 font-mono text-[11px] text-on-surface focus:border-primary/40 focus:outline-none"
              >
                {BATCH_OPTIONS.map(option => (
                  <option key={option} value={option}>
                    {option === 'ALL' ? 'All Batches' : `Batch ${option}`}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="font-mono text-[10px] uppercase tracking-wider text-outline">
              Body
            </label>
            <textarea
              value={body}
              onChange={event => setBody(event.target.value)}
              rows={5}
              maxLength={1200}
              placeholder="Write the notice details shown to students on their cockpit dashboard."
              className="w-full resize-y rounded border border-white/[0.06] bg-surface-container-lowest px-3 py-2 text-xs leading-relaxed text-on-surface placeholder:text-outline focus:border-primary/40 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-on-surface-variant">
              <input
                type="checkbox"
                checked={pinned}
                onChange={event => setPinned(event.target.checked)}
                className="h-3.5 w-3.5 accent-[#4cd7f6]"
              />
              Pin to top
            </label>
            <label className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-on-surface-variant">
              <input
                type="checkbox"
                checked={priority === 'HIGH'}
                onChange={event => setPriority(event.target.checked ? 'HIGH' : 'NORMAL')}
                className="h-3.5 w-3.5 accent-[#4cd7f6]"
              />
              High priority
            </label>
          </div>

          <div className="space-y-2 rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-on-surface-variant">
                <input
                  type="radio"
                  name="publish-mode"
                  checked={mode === 'now'}
                  onChange={() => setMode('now')}
                  className="accent-[#4cd7f6]"
                />
                Publish now
              </label>
              <label className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-on-surface-variant">
                <input
                  type="radio"
                  name="publish-mode"
                  checked={mode === 'schedule'}
                  onChange={() => setMode('schedule')}
                  className="accent-[#4cd7f6]"
                />
                Schedule
              </label>
            </div>
            {mode === 'schedule' && (
              <input
                type="datetime-local"
                value={publishAt}
                onChange={event => setPublishAt(event.target.value)}
                className="w-full rounded border border-white/[0.06] bg-surface-container-lowest px-3 py-2 font-mono text-[11px] text-on-surface focus:border-primary/40 focus:outline-none"
              />
            )}
          </div>

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary-container py-2.5 text-xs font-bold uppercase tracking-wider text-on-primary-container transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[16px]">
              {mode === 'now' ? 'send' : 'schedule_send'}
            </span>
            {busy ? 'Saving…' : mode === 'now' ? 'Publish Announcement' : 'Schedule Announcement'}
          </button>
        </form>

        {/* Live preview */}
        <div className="space-y-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-outline">
            Live Student Preview
          </span>
          <div className="rounded-xl border border-primary/25 bg-surface-container-low/70 p-4">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-primary/20 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-primary">
                {meta.label}
              </span>
              {pinned && (
                <span className="material-symbols-outlined text-[16px] text-tertiary">
                  push_pin
                </span>
              )}
            </div>
            <h4 className="mt-2 text-sm font-bold leading-snug text-on-surface">
              {previewTitle}
            </h4>
            <div className="mt-1 font-mono text-[10px] uppercase tracking-wider text-secondary">
              {scopeLabel}
            </div>
            <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-on-surface-variant">
              {previewBody}
            </p>
            <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2 font-mono text-[9px] uppercase tracking-wider text-outline">
              <span>BMCE Academic Office</span>
              <span>{priority === 'HIGH' ? 'High Priority' : 'Normal'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Published archive */}
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
          <h3 className="text-sm font-bold text-on-surface">Notice Archive</h3>
          <span className="font-mono text-[10px] uppercase tracking-wider text-outline">
            {announcements.length} record{announcements.length === 1 ? '' : 's'}
          </span>
        </div>

        {announcements.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
            <span className="material-symbols-outlined text-[32px] text-outline">campaign</span>
            <p className="text-xs text-outline">
              No notices yet for this scope. Published announcements appear on student dashboards
              immediately.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {announcements.map(item => {
              const itemMeta = TYPE_META[item.type];
              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 rounded-lg border border-white/[0.06] bg-surface-container-lowest/50 p-3 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider ${itemMeta.tone}`}>
                        <span className="material-symbols-outlined text-[14px]">
                          {itemMeta.icon}
                        </span>
                        {itemMeta.label}
                      </span>
                      <span className={`rounded-full border px-2 py-0.5 font-mono text-[9px] font-bold uppercase ${statusTone[item.status]}`}>
                        {item.status}
                      </span>
                      {item.pinned && (
                        <span className="font-mono text-[9px] uppercase tracking-wider text-tertiary">
                          Pinned
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs font-semibold text-on-surface">{item.title}</p>
                    <p className="line-clamp-2 text-[11px] leading-relaxed text-on-surface-variant">
                      {item.body}
                    </p>
                    <div className="font-mono text-[9px] uppercase tracking-wider text-outline">
                      {semesterText(item.semester)}
                      {item.deptCode !== 'ALL' ? ` · ${item.deptCode}` : ''}
                      {item.batch !== 'ALL' ? ` · ${item.batch}` : ''}
                      {' · '}
                      {item.status === 'PUBLISHED' ? 'Published' : 'Scheduled'} {formatDate(item.publishAt)}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {item.status !== 'PUBLISHED' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handlePublishNow(item)}
                        className="rounded border border-primary/25 bg-primary/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-primary transition hover:bg-primary/20 disabled:opacity-50"
                      >
                        Publish
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDelete(item)}
                      className="rounded border border-error/25 bg-error/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-error transition hover:bg-error/20 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
