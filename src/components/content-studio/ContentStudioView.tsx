import React, { useEffect, useMemo, useState } from 'react';
import type { Announcement, SemesterScope, StudyMaterial, User } from '../../types';
import { contentService } from '../../services/contentService';
import { AnnouncementsTab } from './AnnouncementsTab';
import { TimetableTab } from './TimetableTab';
import { MarksTab } from './MarksTab';
import { AttendanceTab } from './AttendanceTab';

type StudioTab = 'materials' | 'announcements' | 'timetable' | 'marks' | 'audit';

interface ContentStudioViewProps {
  students: User[];
  materials: StudyMaterial[];
}

const SEMESTER_OPTIONS: SemesterScope[] = ['ALL', 1, 2, 3, 4, 5, 6, 7, 8];

const semesterLabel = (value: SemesterScope): string =>
  value === 'ALL' ? 'ALL SEMESTERS' : `S${value}`;

const inScope = (semester: SemesterScope | undefined, selected: SemesterScope): boolean =>
  selected === 'ALL' || semester === 'ALL' || semester === selected;

const TABS: Array<{ id: StudioTab; label: string; icon: string }> = [
  { id: 'materials', label: 'Study Materials & Syllabus', icon: 'folder_special' },
  { id: 'announcements', label: 'Announcements & Notices', icon: 'campaign' },
  { id: 'timetable', label: 'Timetable & Slot Matrix', icon: 'calendar_view_week' },
  { id: 'marks', label: 'Marks & Internal Assessments', icon: 'assignment_turned_in' },
  { id: 'audit', label: 'Attendance Tracking & Logs', icon: 'verified_user' },
];

const csvEscape = (value: unknown): string => {
  const text = value === undefined || value === null ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
};

const EmptyPane: React.FC<{ icon: string; title: string; detail: string }> = ({
  icon,
  title,
  detail,
}) => (
  <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
    <span className="material-symbols-outlined text-[40px] text-outline">{icon}</span>
    <p className="text-sm font-semibold text-on-surface">{title}</p>
    <p className="max-w-md text-xs leading-relaxed text-outline">{detail}</p>
  </div>
);

export const ContentStudioView: React.FC<ContentStudioViewProps> = ({ students, materials }) => {
  const [semester, setSemester] = useState<SemesterScope>('ALL');
  const [tab, setTab] = useState<StudioTab>('materials');
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [timetableCount, setTimetableCount] = useState(0);
  const [marksCount, setMarksCount] = useState(0);
  const [attendanceCount, setAttendanceCount] = useState(0);

  useEffect(() => {
    const unsubscribe = contentService.listenAnnouncements(
      { semester, includeDrafts: true },
      setAnnouncements
    );
    return () => unsubscribe();
  }, [semester]);

  const scopedMaterials = useMemo(
    () => materials.filter(material => inScope(material.semester, semester)),
    [materials, semester]
  );

  const scopedStudents = useMemo(
    () =>
      students.filter(
        student =>
          student.role === 'STUDENT' &&
          student.status === 'ACTIVE' &&
          inScope(student.semester, semester)
      ),
    [students, semester]
  );

  const tabCounts: Record<StudioTab, number> = {
    materials: scopedMaterials.length,
    announcements: announcements.length,
    timetable: timetableCount,
    marks: marksCount,
    audit: attendanceCount,
  };

  const exportSnapshot = () => {
    const header = ['Resource', 'Course', 'Category', 'Semester', 'Uploaded', 'Size', 'Link'];
    const rows = scopedMaterials.map(material => [
      material.title,
      material.subjectCode,
      material.category,
      String(material.semester),
      material.uploadDate,
      material.fileSize,
      material.fileUrl || material.downloadUrl,
    ]);
    const csv = [header, ...rows].map(row => row.map(csvEscape).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `bmce-content-snapshot-${String(semester).toLowerCase()}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const kpis = [
    {
      label: 'Enrolled Students',
      value: String(scopedStudents.length),
      hint: 'Active cohort',
      icon: 'groups',
      tone: 'text-primary',
    },
    {
      label: 'Course Files',
      value: String(scopedMaterials.length),
      hint: 'Indexed resources',
      icon: 'folder_special',
      tone: 'text-secondary',
    },
    {
      label: 'Attendance Log',
      value: '—',
      hint: 'No roster committed',
      icon: 'fact_check',
      tone: 'text-tertiary',
    },
    {
      label: 'Series Assessments',
      value: '—',
      hint: 'Awaiting marks batch',
      icon: 'assignment',
      tone: 'text-on-surface',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Command header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-outline">
            <span>Admin Console</span>
            <span className="text-outline-variant">/</span>
            <span className="text-primary">Content Studio</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface sm:text-[28px]">
            Academic Content &amp; Operations Studio
          </h1>
          <p className="max-w-2xl text-xs leading-relaxed text-on-surface-variant">
            Semester-scoped control plane for syllabus resources, notices, timetable slots,
            internal marks and attendance registers.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 lg:shrink-0 lg:flex-nowrap">
          <span className="rounded-md border border-primary/25 bg-primary/10 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-primary">
            KTU 2024 Autonomous
          </span>
          <button
            type="button"
            onClick={() => setTab('materials')}
            className="flex items-center gap-2 rounded-lg bg-primary-container px-3.5 py-2 text-xs font-bold text-on-primary-container transition hover:brightness-110"
          >
            <span className="material-symbols-outlined text-[18px]">upload_file</span>
            New Upload
          </button>
          <button
            type="button"
            onClick={exportSnapshot}
            className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-on-surface transition hover:bg-white/[0.08]"
          >
            <span className="material-symbols-outlined text-[18px]">download</span>
            Export Snapshot
          </button>
        </div>
      </div>

      {/* Semester selector */}
      <div className="glass-panel rounded-xl p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-outline">
            Select Target Academic Semester
          </span>
          <span className="font-mono text-[10px] text-secondary">Auto-filtered cohort views</span>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {SEMESTER_OPTIONS.map(option => {
            const active = option === semester;
            return (
              <button
                key={String(option)}
                type="button"
                onClick={() => setSemester(option)}
                aria-pressed={active}
                className={`shrink-0 rounded-lg border px-3 py-1.5 font-mono text-[10px] font-bold transition ${
                  active
                    ? 'border-primary/40 bg-primary-container text-on-primary-container shadow-sm'
                    : 'border-outline-variant/50 bg-surface-container-lowest text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {semesterLabel(option)}
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(kpi => (
          <div
            key={kpi.label}
            className="glass-panel flex items-center justify-between rounded-xl p-4"
          >
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-outline">
                {kpi.label}
              </span>
              <span className={`font-mono text-2xl font-bold ${kpi.tone}`}>{kpi.value}</span>
              <span className="font-mono text-[10px] text-outline">{kpi.hint}</span>
            </div>
            <span className={`material-symbols-outlined text-[30px] ${kpi.tone} opacity-70`}>
              {kpi.icon}
            </span>
          </div>
        ))}
      </div>

      {/* Studio tabs */}
      <div className="glass-panel rounded-xl p-1">
        <div className="flex flex-wrap items-center gap-1">
          {TABS.map(item => {
            const active = tab === item.id;
            const count = tabCounts[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-primary-container text-on-primary-container shadow-sm'
                    : 'text-on-surface-variant hover:bg-white/[0.04] hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">{item.icon}</span>
                <span>{item.label}</span>
                {count > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                      active
                        ? 'bg-surface/25 text-on-primary-container'
                        : 'bg-white/[0.06] text-outline'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Studio panes */}
      <div className="glass-panel rounded-xl p-4 shadow-2xl sm:p-6">
        {tab === 'materials' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-3">
              <div>
                <h2 className="text-sm font-bold text-on-surface">
                  Study Materials &amp; Syllabus
                </h2>
                <p className="text-xs text-on-surface-variant">
                  {scopedMaterials.length} resource{scopedMaterials.length === 1 ? '' : 's'} indexed
                  for {semesterLabel(semester)}.
                </p>
              </div>
              <span className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 font-mono text-[10px] text-primary">
                {semesterLabel(semester)}
              </span>
            </div>

            {scopedMaterials.length === 0 ? (
              <EmptyPane
                icon="folder_off"
                title="No resources for this semester"
                detail="Uploaded syllabus files, question banks and lab manuals will be listed here. Use New Upload to add the first file."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="font-mono text-[10px] uppercase tracking-wider text-outline">
                      <th className="px-3 py-2">Resource Document</th>
                      <th className="px-3 py-2">Course Code</th>
                      <th className="px-3 py-2">Category</th>
                      <th className="px-3 py-2">Semester</th>
                      <th className="px-3 py-2">Uploaded</th>
                      <th className="px-3 py-2 text-right">Size</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs text-on-surface-variant">
                    {scopedMaterials.slice(0, 12).map(material => (
                      <tr
                        key={material.id}
                        className="border-t border-white/[0.04] hover:bg-white/[0.02]"
                      >
                        <td className="px-3 py-2.5">
                          <div className="flex flex-col">
                            <span className="font-medium text-on-surface">{material.title}</span>
                            <span className="font-mono text-[10px] text-outline">
                              {material.fileName || material.fileType.toUpperCase()}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] text-secondary">
                          {material.subjectCode}
                        </td>
                        <td className="px-3 py-2.5">{material.category}</td>
                        <td className="px-3 py-2.5 font-mono text-[11px]">
                          {String(material.semester)}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] text-outline">
                          {material.uploadDate}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-[11px] text-outline">
                          {material.fileSize}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'announcements' && (
          <AnnouncementsTab semester={semester} announcements={announcements} />
        )}

        {tab === 'timetable' && (
          <TimetableTab semester={semester} onCountChange={setTimetableCount} />
        )}

        {tab === 'marks' && (
          <MarksTab
            semester={semester}
            students={students}
            materials={scopedMaterials}
            onCountChange={setMarksCount}
          />
        )}

        {tab === 'audit' && (
          <AttendanceTab
            semester={semester}
            students={students}
            materials={scopedMaterials}
            onCountChange={setAttendanceCount}
          />
        )}
      </div>
    </div>
  );
};
