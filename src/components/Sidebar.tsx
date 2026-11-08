import React from 'react';

export type NavTab =
  | 'dashboard'
  | 'profile'
  | 'timetable'
  | 'classmates'
  | 'resources'
  | 'self-improvement'
  | 'admin-portal'
  | 'admin-approvals'
  | 'admin-students'
  | 'admin-audit'
  | 'admin-email'
  | 'content-studio'
  | 'architecture-guide';

interface NavItem {
  id: NavTab;
  label: string;
  icon: string;
  badge?: string;
}

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  isAdmin: boolean;
  pendingApprovalsCount: number;
  pendingProfileRequestsCount: number;
  mobileMenuOpen?: boolean;
  onCloseMobile?: () => void;
  onLogout?: () => void;
}

const STUDENT_NAV: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: 'grid_view' },
  { id: 'profile', label: 'Academics & Attendance', icon: 'school' },
  { id: 'timetable', label: 'Timetable', icon: 'calendar_month' },
  { id: 'resources', label: 'Study Resources', icon: 'folder_open', badge: 'LIVE' },
  { id: 'classmates', label: 'Classmates', icon: 'group' },
  { id: 'self-improvement', label: 'AI Assistant', icon: 'neurology', badge: 'NOVA' },
];

const CONTROL_NAV: NavItem[] = [
  { id: 'admin-portal', label: 'Admin Overview', icon: 'admin_panel_settings' },
  { id: 'admin-approvals', label: 'Approvals Queue', icon: 'verified_user' },
  { id: 'admin-students', label: 'Students Directory', icon: 'group' },
  { id: 'content-studio', label: 'Content Studio', icon: 'folder_special', badge: 'NEW' },
  { id: 'admin-audit', label: 'Audit Logs', icon: 'receipt_long' },
  { id: 'admin-email', label: 'Email Logs', icon: 'mail' },
];

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  isAdmin,
  pendingApprovalsCount,
  pendingProfileRequestsCount,
  mobileMenuOpen,
  onCloseMobile,
}) => {
  const handleNav = (tab: NavTab) => {
    onSelectTab(tab);
    if (onCloseMobile) onCloseMobile();
  };

  const totalPending = pendingApprovalsCount + pendingProfileRequestsCount;

  const renderItem = (item: NavItem) => {
    const isActive = currentTab === item.id;
    const hasPendingBadge = item.id === 'admin-approvals' && totalPending > 0;
    const badge = hasPendingBadge ? String(totalPending) : item.badge;

    return (
      <button
        key={item.id}
        onClick={() => handleNav(item.id)}
        className={`group w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors ${
          isActive
            ? 'bg-primary-container text-on-primary-container font-semibold shadow-sm shadow-cyan-500/20'
            : 'text-on-surface-variant hover:bg-white/[0.04] hover:text-on-surface'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <span
            className={`material-symbols-outlined text-[18px] shrink-0 ${
              isActive ? 'text-on-primary-container' : 'text-outline group-hover:text-primary'
            }`}
          >
            {item.icon}
          </span>
          <span className="truncate">{item.label}</span>
        </span>
        {badge && (
          <span
            className={`shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[9px] font-bold border ${
              hasPendingBadge
                ? 'bg-error/15 text-error border-error/30'
                : 'bg-primary/10 text-primary border-primary/25'
            }`}
          >
            {badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <>
      {mobileMenuOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-black/70 backdrop-blur-sm md:hidden"
        />
      )}

      <aside
        className={`fixed md:sticky top-16 z-30 flex h-[calc(100vh-4rem)] w-72 shrink-0 flex-col justify-between overflow-y-auto border-r border-white/[0.06] bg-surface-container-lowest/70 backdrop-blur-xl transition-transform duration-300 ease-in-out ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="space-y-6 p-4">
          {/* Student node */}
          <div>
            <div className="mb-2 flex items-center justify-between px-3">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-outline">
                Student Node
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-tertiary">
                <span className="h-1.5 w-1.5 rounded-full bg-tertiary animate-pulse" />
                Online
              </span>
            </div>
            <nav className="space-y-0.5">{STUDENT_NAV.map(renderItem)}</nav>
          </div>

          {/* Control room (administrators only) */}
          {isAdmin && (
            <div>
              <div className="mb-2 flex items-center justify-between px-3">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-outline">
                  Control Room
                </span>
                <span className="rounded border border-purple-500/30 bg-purple-500/10 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-purple-300">
                  Elevated
                </span>
              </div>
              <nav className="space-y-0.5">{CONTROL_NAV.map(renderItem)}</nav>
            </div>
          )}

          {/* Project deliverables */}
          <div>
            <div className="mb-2 px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-outline">
              Project
            </div>
            <button
              onClick={() => handleNav('architecture-guide')}
              className={`w-full flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-[13px] font-medium transition-colors ${
                currentTab === 'architecture-guide'
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                  : 'border-white/[0.06] bg-white/[0.02] text-on-surface-variant hover:bg-white/[0.05] hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px] text-amber-400">
                schema
              </span>
              <span className="flex flex-col text-left leading-tight">
                <span>Architecture &amp; DDL</span>
                <span className="text-[10px] text-outline">Roadmap &amp; schemas</span>
              </span>
            </button>
          </div>
        </div>

        {/* Footer status */}
        <div className="space-y-1 border-t border-white/[0.06] bg-surface/60 p-4 font-mono text-[10px] text-outline">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-tertiary">
              <span className="h-1.5 w-1.5 rounded-full bg-tertiary animate-pulse" />
              Academic Cloud
            </span>
            <span className="uppercase tracking-wider">Connected</span>
          </div>
          <p className="text-outline-variant">
            KTU Regulation · 2024 AUTO
          </p>
        </div>
      </aside>
    </>
  );
};
