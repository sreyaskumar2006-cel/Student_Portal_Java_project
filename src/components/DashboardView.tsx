import React from 'react';
import { User, AcademicRecord, ExamNotice, TimetableSlot, Announcement } from '../types';
import { NavTab } from './Sidebar';

interface DashboardViewProps {
  user: User;
  academic: AcademicRecord;
  examNotice: ExamNotice;
  onNavigate: (tab: NavTab) => void;
  pendingRequestCount: number;
  timetable?: TimetableSlot[];
  announcements?: Announcement[];
}

const DAY_KEYS: Array<TimetableSlot['day']> = ['MON', 'TUE', 'WED', 'THU', 'FRI'];

const greetingForHour = (hour: number) => {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

const initialsOf = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part.charAt(0).toUpperCase())
    .join('');

export const DashboardView: React.FC<DashboardViewProps> = ({
  user,
  academic,
  examNotice,
  onNavigate,
  pendingRequestCount,
  timetable = [],
  announcements = [],
}) => {
  const firstName = user.name.split(' ')[0];
  const greeting = greetingForHour(new Date().getHours());
  const overallAttendance = academic.attendancePercentage.toFixed(1);
  const semester = user.semester || academic.semester || 5;

  const todayKey = DAY_KEYS[(new Date().getDay() + 6) % 7];
  const todaySlots = timetable
    .filter(slot => slot.day === todayKey)
    .sort((a, b) => a.periodIndex - b.periodIndex)
    .slice(0, 4);
  const weekSlots = DAY_KEYS.map(
    day =>
      timetable
        .filter(slot => slot.day === day)
        .sort((a, b) => a.periodIndex - b.periodIndex)[0]
  )
    .filter((slot): slot is TimetableSlot => Boolean(slot))
    .slice(0, 4);
  const displaySlots = todaySlots.length > 0 ? todaySlots : weekSlots;
  const hasToday = todaySlots.length > 0;

  const examTimestamp = Date.parse(examNotice.date);
  const daysToExam = Number.isNaN(examTimestamp)
    ? null
    : Math.max(0, Math.ceil((examTimestamp - Date.now()) / 86_400_000));

  const liveAnnouncements = announcements.map(item => {
    const config =
      item.type === 'EXAM_DIRECTIVE'
        ? { tag: 'EXAM', tone: 'primary', icon: 'event' }
        : item.type === 'FEE_NOTICE'
        ? { tag: 'FEE', tone: 'warning', icon: 'payments' }
        : item.type === 'PLACEMENT'
        ? { tag: 'PLACEMENT', tone: 'secondary', icon: 'work' }
        : item.type === 'HOLIDAY'
        ? { tag: 'HOLIDAY', tone: 'tertiary', icon: 'celebration' }
        : { tag: 'NOTICE', tone: 'neutral', icon: 'campaign' };
    return {
      ...config,
      title: item.title,
      body: item.body,
    };
  });

  const derivedAnnouncements = [
    {
      tag: 'EXAM',
      tone: 'primary' as const,
      icon: 'event',
      title: examNotice.title,
      body: `${examNotice.date} · ${examNotice.time} · ${examNotice.hall}`,
    },
    ...(academic.feePending > 0
      ? [
          {
            tag: 'FEE',
            tone: 'warning' as const,
            icon: 'payments',
            title: 'Tuition balance outstanding',
            body: `₹${academic.feePending.toLocaleString('en-IN')} pending for Semester ${semester}.`,
          },
        ]
      : []),
    ...(pendingRequestCount > 0
      ? [
          {
            tag: 'PROFILE',
            tone: 'secondary' as const,
            icon: 'edit_document',
            title: `${pendingRequestCount} profile request${pendingRequestCount > 1 ? 's' : ''} in review`,
            body: 'An administrator will verify your submitted changes shortly.',
          },
        ]
      : []),
    {
      tag: 'GENERAL',
      tone: 'neutral' as const,
      icon: 'campaign',
      title: 'KTU 2024 scheme in effect',
      body: 'Continuous internal evaluation follows the 2024 autonomous regulations.',
    },
  ].slice(0, 3);

  const feed = [...liveAnnouncements, ...derivedAnnouncements].slice(0, 3);

  const toneClasses: Record<string, string> = {
    primary: 'border-primary/25 bg-primary/5',
    warning: 'border-amber-500/25 bg-amber-500/5',
    secondary: 'border-secondary/25 bg-secondary/5',
    tertiary: 'border-tertiary/25 bg-tertiary/5',
    neutral: 'border-white/[0.07] bg-white/[0.03]',
  };
  const toneText: Record<string, string> = {
    primary: 'text-primary',
    warning: 'text-amber-300',
    secondary: 'text-secondary',
    tertiary: 'text-tertiary',
    neutral: 'text-on-surface-variant',
  };

  const quickActions: Array<{
    id: NavTab;
    label: string;
    caption: string;
    icon: string;
    accent: string;
    iconColor: string;
  }> = [
    {
      id: 'timetable',
      label: 'Timetable',
      caption: 'Class schedule',
      icon: 'calendar_month',
      accent: 'border-tertiary/25 bg-tertiary/5 hover:bg-tertiary/10',
      iconColor: 'text-tertiary',
    },
    {
      id: 'resources',
      label: 'Notes & Slides',
      caption: 'Study materials',
      icon: 'folder_open',
      accent: 'border-amber-500/25 bg-amber-500/5 hover:bg-amber-500/10',
      iconColor: 'text-amber-300',
    },
    {
      id: 'profile',
      label: 'Request Edit',
      caption: 'Update profile',
      icon: 'edit_document',
      accent: 'border-purple-500/25 bg-purple-500/5 hover:bg-purple-500/10',
      iconColor: 'text-purple-300',
    },
    {
      id: 'resources',
      label: 'KTU Syllabus',
      caption: 'Scheme & rules',
      icon: 'description',
      accent: 'border-secondary/25 bg-secondary/5 hover:bg-secondary/10',
      iconColor: 'text-secondary',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Welcome command bar */}
      <section className="glass-panel relative overflow-hidden rounded-xl p-5 shadow-2xl sm:p-6">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-headline-lg-mobile font-bold tracking-tight text-on-surface sm:text-headline-lg">
                {greeting}, {firstName}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full border border-tertiary/25 bg-tertiary/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-tertiary">
                <span className="h-1.5 w-1.5 rounded-full bg-tertiary animate-pulse" />
                Enrolled Active
              </span>
            </div>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-outline">
              {user.department || 'Department of Computer Science and Engineering'} · Semester{' '}
              {semester} · Roll {user.rollNo || '—'} · {user.studentId || user.id}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={() => onNavigate('self-improvement')}
              className="flex items-center gap-2 rounded-lg border border-primary/25 bg-primary/10 px-3.5 py-2 text-xs font-semibold text-primary transition hover:bg-primary/15"
            >
              <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
              AI Recommendations
            </button>
            <button
              onClick={() => onNavigate('profile')}
              className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-on-surface-variant transition hover:bg-white/[0.08] hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-[16px]">badge</span>
              View Profile
            </button>
          </div>
        </div>
      </section>

      {/* KPI grid */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="glass-card glass-card-hover rounded-xl p-5">
          <div className="mb-3 flex items-start justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-outline">
              CGPA (Current)
            </span>
            <span className="material-symbols-outlined text-[18px] text-primary">
              workspace_premium
            </span>
          </div>
          <div className="font-mono text-3xl font-bold text-on-surface">{academic.gpa.toFixed(1)}</div>
          <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] text-tertiary">
            <span className="h-1.5 w-1.5 rounded-full bg-tertiary" />
            Top 10% in CSE batch
          </div>
        </div>

        <div className="glass-card glass-card-hover rounded-xl p-5">
          <div className="mb-3 flex items-start justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-outline">
              Attendance
            </span>
            <span className="material-symbols-outlined text-[18px] text-tertiary">how_to_reg</span>
          </div>
          <div className="font-mono text-3xl font-bold text-on-surface">{overallAttendance}%</div>
          <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] text-tertiary">
            <span className="h-1.5 w-1.5 rounded-full bg-tertiary" />
            Above KTU 85% requirement
          </div>
        </div>

        <div className="glass-card glass-card-hover rounded-xl p-5">
          <div className="mb-3 flex items-start justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-outline">
              Backlogs
            </span>
            <span className="material-symbols-outlined text-[18px] text-secondary">warning</span>
          </div>
          <div className="font-mono text-3xl font-bold text-on-surface">{academic.backlogs}</div>
          <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] text-on-surface-variant">
            <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
            {academic.backlogs === 0 ? 'Clear academic record' : 'Action required'}
          </div>
        </div>

        <div className="glass-card glass-card-hover rounded-xl p-5">
          <div className="mb-3 flex items-start justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-outline">
              Fee Pending
            </span>
            <span className="material-symbols-outlined text-[18px] text-amber-300">payments</span>
          </div>
          <div className="font-mono text-3xl font-bold text-on-surface">
            ₹{academic.feePending.toLocaleString('en-IN')}
          </div>
          <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] text-amber-300">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            Sem {semester} tuition (total ₹{academic.totalFee.toLocaleString('en-IN')})
          </div>
        </div>
      </section>

      {/* Main workspace split */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left column */}
        <div className="space-y-5 lg:col-span-7">
          {/* Today's timeline */}
          <section className="glass-panel rounded-xl p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-headline-md font-bold text-on-surface">
                  {hasToday
                    ? "Today's Academic Timeline"
                    : displaySlots.length > 0
                    ? "This Week's Schedule"
                    : 'Upcoming Exam'}
                </h2>
                <p className="font-mono text-[10px] uppercase tracking-wider text-outline">
                  {hasToday ? todayKey : displaySlots.length > 0 ? 'Weekly view' : 'KTU internal series'} ·
                  Current semester
                </p>
              </div>
              <span className="rounded-md border border-primary/20 bg-primary/10 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-primary">
                {hasToday ? 'Live schedule' : displaySlots.length > 0 ? 'Weekly view' : 'Notice board'}
              </span>
            </div>

            {displaySlots.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {displaySlots.map((slot, index) => (
                  <div
                    key={slot.id}
                    className={`rounded-lg border p-3 ${
                      index === 0
                        ? 'glass-active-card'
                        : 'border-white/[0.07] bg-white/[0.02]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider">
                      <span className="text-primary">{slot.time}</span>
                      <span className="text-outline">
                        {hasToday ? '' : `${slot.day} · `}P{slot.periodIndex + 1}
                      </span>
                    </div>
                    <div className="mt-2 text-sm font-semibold text-on-surface">
                      {slot.subjectName}
                    </div>
                    <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-outline">
                      <span>{slot.subjectCode}</span>
                      <span>{slot.room}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col justify-between gap-3 rounded-lg border border-rose-500/25 bg-rose-500/[0.06] p-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <div className="mb-1 flex items-center gap-2">
                    <span className="rounded bg-rose-500 px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-surface">
                      Exam
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-outline">
                      {examNotice.date}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-on-surface">{examNotice.title}</div>
                  <div className="mt-1 font-mono text-[10px] text-outline">
                    {examNotice.syllabusCovered}
                  </div>
                </div>
                <button
                  onClick={() => onNavigate('resources')}
                  className="shrink-0 self-start rounded-lg border border-rose-500/30 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/25 sm:self-center"
                >
                  View exam notes
                </button>
              </div>
            )}

            {/* Quick actions */}
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {quickActions.map(action => (
                <button
                  key={action.label}
                  onClick={() => onNavigate(action.id)}
                  className={`flex flex-col items-center justify-center gap-2 rounded-lg border p-3 text-center transition ${action.accent}`}
                >
                  <span className={`material-symbols-outlined text-[20px] ${action.iconColor}`}>
                    {action.icon}
                  </span>
                  <span className="text-xs font-semibold text-on-surface">{action.label}</span>
                  <span className="font-mono text-[9px] uppercase tracking-wider text-outline">
                    {action.caption}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Attendance breakdown */}
          <section className="glass-panel rounded-xl p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-headline-md font-bold text-on-surface">
                Subject Attendance Breakdown
              </h2>
              <span className="font-mono text-[11px] text-outline">
                Overall <span className="text-primary">{overallAttendance}%</span>
              </span>
            </div>

            <div className="space-y-4">
              {academic.attendanceBreakdown.map(item => {
                const tone =
                  item.percentage >= 85
                    ? 'from-tertiary to-emerald-400'
                    : item.percentage >= 75
                    ? 'from-amber-400 to-amber-500'
                    : 'from-error to-rose-400';
                return (
                  <div key={item.subjectCode}>
                    <div className="mb-1.5 flex items-baseline justify-between gap-3">
                      <div className="min-w-0">
                        <span className="font-mono text-[11px] text-primary">
                          {item.subjectCode}
                        </span>
                        <span className="ml-2 truncate text-xs text-on-surface-variant">
                          {item.subjectName}
                        </span>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-xs font-semibold ${
                          item.percentage >= 85 ? 'text-tertiary' : 'text-amber-300'
                        }`}
                      >
                        {item.percentage}% ({item.attendedClasses}/{item.totalClasses})
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${tone} transition-all duration-500`}
                        style={{ width: `${Math.min(100, item.percentage)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3 font-mono text-[10px] uppercase tracking-wider text-outline">
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-tertiary" /> Above 85%
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" /> Condonation zone
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-error" /> Below 75%
              </span>
            </div>
          </section>

          {/* Internal marks */}
          <section className="glass-panel rounded-xl p-5 shadow-2xl">
            <div className="mb-2 flex items-center justify-between border-b border-white/[0.06] pb-3">
              <h2 className="text-headline-sm font-bold text-on-surface">
                Internal Assessment Marks
              </h2>
              <span className="font-mono text-[10px] uppercase tracking-wider text-outline">
                Series I &amp; II
              </span>
            </div>
            <div className="divide-y divide-white/[0.04]">
              {academic.grades.slice(0, 4).map(grade => (
                <div key={grade.subjectCode} className="flex items-center justify-between py-2.5">
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] text-primary">{grade.subjectCode}</div>
                    <div className="truncate text-xs text-on-surface-variant">
                      {grade.subjectName}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono text-xs font-bold text-on-surface">
                      {grade.totalInternal}/50
                    </span>
                    <span className="rounded border border-primary/20 bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] text-primary">
                      {grade.grade}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <button
              onClick={() => onNavigate('profile')}
              className="mt-2 block w-full pt-2 text-center text-xs font-medium text-primary transition hover:text-secondary"
            >
              View full grade sheet &amp; credits →
            </button>
          </section>
        </div>

        {/* Right column */}
        <div className="space-y-5 lg:col-span-5">
          {/* Exam countdown */}
          <section className="glass-panel relative overflow-hidden rounded-xl p-5 shadow-2xl">
            <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-rose-500/10 blur-2xl" />
            <div className="relative">
              <div className="mb-1 flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-rose-300">
                <span className="material-symbols-outlined text-[14px]">event</span>
                Upcoming exam
              </div>
              <h2 className="text-headline-md font-bold text-on-surface">{examNotice.title}</h2>
              <p className="mt-1 text-xs text-on-surface-variant">{examNotice.syllabusCovered}</p>

              <div className="mt-4 grid grid-cols-3 gap-2">
                <div className="rounded-lg border border-white/[0.07] bg-surface-dim/60 p-2.5 text-center">
                  <div className="font-mono text-xl font-bold text-primary">
                    {daysToExam ?? '—'}
                  </div>
                  <div className="font-mono text-[9px] uppercase tracking-wider text-outline">
                    Days left
                  </div>
                </div>
                <div className="rounded-lg border border-white/[0.07] bg-surface-dim/60 p-2.5 text-center">
                  <div className="truncate font-mono text-[11px] font-semibold text-on-surface">
                    {examNotice.time.split(' - ')[0] || examNotice.time}
                  </div>
                  <div className="font-mono text-[9px] uppercase tracking-wider text-outline">
                    Starts
                  </div>
                </div>
                <div className="rounded-lg border border-white/[0.07] bg-surface-dim/60 p-2.5 text-center">
                  <div className="truncate font-mono text-[11px] font-semibold text-on-surface">
                    {examNotice.hall.split('(')[0].trim()}
                  </div>
                  <div className="font-mono text-[9px] uppercase tracking-wider text-outline">
                    Venue
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-outline">
                <span>{examNotice.date}</span>
                <span className="text-tertiary">{examNotice.subject}</span>
              </div>
            </div>
          </section>

          {/* Announcements */}
          <section className="glass-panel rounded-xl p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-headline-sm font-bold text-on-surface">Announcements</h2>
              <span className="font-mono text-[10px] uppercase tracking-wider text-outline">
                Live
              </span>
            </div>
            <div className="space-y-2.5">
              {feed.map((item, index) => (
                <div
                  key={`${item.tag}-${item.title}-${index}`}
                  className={`rounded-lg border p-3 ${toneClasses[item.tone]}`}
                >
                  <div className="flex items-center gap-2 font-mono text-[9px] font-semibold uppercase tracking-wider">
                    <span className={`material-symbols-outlined text-[14px] ${toneText[item.tone]}`}>
                      {item.icon}
                    </span>
                    <span className={toneText[item.tone]}>{item.tag}</span>
                  </div>
                  <div className="mt-1 text-xs font-semibold text-on-surface">{item.title}</div>
                  <div className="mt-0.5 text-[11px] leading-relaxed text-on-surface-variant">
                    {item.body}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Study resources */}
          <section className="glass-panel rounded-xl p-5 shadow-2xl">
            <div className="mb-1 flex items-center justify-between">
              <h2 className="text-headline-sm font-bold text-on-surface">Study Resources</h2>
              <span className="material-symbols-outlined text-[18px] text-outline">
                folder_open
              </span>
            </div>
            <p className="mb-3 text-xs leading-relaxed text-on-surface-variant">
              Subject notes, lecture slides, and KTU question banks curated by BMCE faculty.
            </p>
            <button
              onClick={() => onNavigate('resources')}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary-container py-2.5 text-xs font-bold uppercase tracking-wider text-on-primary-container shadow-md shadow-cyan-500/20 transition hover:bg-primary"
            >
              <span>Open repository</span>
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </button>
          </section>

          {/* Identity summary */}
          <section className="glass-panel rounded-xl p-5 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 font-mono text-sm font-bold text-primary">
                {initialsOf(user.name)}
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-on-surface">{user.name}</div>
                <div className="truncate font-mono text-[10px] text-outline">{user.email}</div>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/[0.06] pt-3 font-mono text-[10px] uppercase tracking-wider">
              <div>
                <div className="text-outline">Roll no</div>
                <div className="text-on-surface">{user.rollNo || '—'}</div>
              </div>
              <div>
                <div className="text-outline">Semester</div>
                <div className="text-on-surface">S{semester}</div>
              </div>
              <div className="col-span-2">
                <div className="text-outline">Student ID</div>
                <div className="text-primary">{user.studentId || user.id}</div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
