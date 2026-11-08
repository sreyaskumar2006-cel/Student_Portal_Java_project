import React from 'react';
import {
  LayoutDashboard,
  UserCheck,
  Calendar,
  Users,
  BookOpen,
  Sparkles,
  ShieldAlert,
  FileCode2,
  Lock,
  LogOut,
} from 'lucide-react';
import { Role } from '../types';

export type NavTab =
  | 'dashboard'
  | 'profile'
  | 'timetable'
  | 'classmates'
  | 'resources'
  | 'self-improvement'
  | 'admin-portal'
  | 'architecture-guide';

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

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  isAdmin,
  pendingApprovalsCount,
  pendingProfileRequestsCount,
  mobileMenuOpen,
  onCloseMobile,
  onLogout,
}) => {
  const handleNav = (tab: NavTab) => {
    onSelectTab(tab);
    if (onCloseMobile) onCloseMobile();
  };

  const studentNavItems = [
    {
      id: 'dashboard' as NavTab,
      label: 'My Academic Dashboard',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: 'profile' as NavTab,
      label: 'My Profile & Records',
      icon: UserCheck,
      badge: 'Private',
    },
    {
      id: 'timetable' as NavTab,
      label: 'Class Timetable',
      icon: Calendar,
      badge: 'KTU',
    },
    {
      id: 'classmates' as NavTab,
      label: 'Classmates Directory',
      icon: Users,
      badge: null,
    },
    {
      id: 'resources' as NavTab,
      label: 'Study Materials',
      icon: BookOpen,
      badge: 'Live',
    },
    {
      id: 'self-improvement' as NavTab,
      label: 'Academic Growth & AI',
      icon: Sparkles,
      badge: 'Smart',
    },
  ];

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-black/70 backdrop-blur-xs z-30 md:hidden"
        />
      )}

      <aside
        className={`fixed md:sticky top-[5.25rem] z-30 w-64 bg-[#0a0f1d] border-r border-cyan-900/20 flex flex-col justify-between shrink-0 h-[calc(100vh-5.25rem)] overflow-y-auto transition-transform duration-300 ease-in-out ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="p-3 space-y-5">
          {/* Admin Navigation Hub (STRICTLY rendered for verified Administrator ONLY) */}
          {isAdmin ? (
            <div>
              <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-purple-400/90 flex items-center justify-between">
                <span>Administrative Access</span>
                <span className="text-[9px] bg-purple-950 text-purple-300 px-1.5 py-0.2 rounded border border-purple-800 font-mono">
                  SECURE
                </span>
              </div>
              <nav className="space-y-1">
                <button
                  onClick={() => handleNav('admin-portal')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition ${
                    currentTab === 'admin-portal'
                      ? 'bg-purple-950/60 text-purple-200 border border-purple-500/50 shadow-md shadow-purple-900/20'
                      : 'text-slate-400 hover:text-purple-200 hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <ShieldAlert className="w-4 h-4 text-purple-400" />
                    <span>Admin Command Page</span>
                  </div>
                  {(pendingApprovalsCount > 0 || pendingProfileRequestsCount > 0) && (
                    <span className="text-[10px] bg-amber-500 text-slate-950 px-1.5 py-0.2 rounded-full font-bold animate-pulse">
                      {pendingApprovalsCount + pendingProfileRequestsCount}
                    </span>
                  )}
                </button>
              </nav>
            </div>
          ) : (
            <div className="px-3 py-2 bg-slate-900/40 border border-slate-800 rounded-lg text-[11px] text-slate-400 flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span>Student Privacy Mode Active</span>
            </div>
          )}

          {/* Student Navigation Items */}
          <div>
            <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-cyan-400/80">
              {isAdmin ? 'Student View Modules' : 'Student Navigation'}
            </div>
            <nav className="space-y-1">
              {studentNavItems.map(item => {
                const Icon = item.icon;
                const isActive = currentTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition ${
                      isActive
                        ? 'bg-gradient-to-r from-cyan-600/30 to-blue-600/20 text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-500/10'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className="text-[9px] px-1.5 py-0.2 rounded font-mono font-bold bg-cyan-950 text-cyan-400 border border-cyan-800">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Engineering Schemas & Architecture */}
          <div>
            <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-amber-400/80">
              Project Deliverables
            </div>
            <button
              onClick={() => handleNav('architecture-guide')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition border ${
                currentTab === 'architecture-guide'
                  ? 'bg-amber-950/40 text-amber-300 border-amber-500/50 shadow-sm'
                  : 'bg-slate-900/40 text-amber-400/90 border-amber-500/20 hover:bg-slate-800/80'
              }`}
            >
              <FileCode2 className="w-4 h-4 text-amber-400 shrink-0" />
              <div className="text-left">
                <div className="leading-tight font-semibold">Architecture & DDL</div>
                <div className="text-[9px] text-slate-400">Roadmap & Schemas</div>
              </div>
            </button>
          </div>
        </div>

        {/* Institutional System Status Footer */}
        <div className="p-3 border-t border-cyan-900/20 bg-slate-950/70 text-[11px] text-slate-400 space-y-1">
          <div className="font-semibold text-slate-300 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Academic Cloud Connected</span>
          </div>
          <p className="text-[10px] text-slate-500 leading-tight">
            BMCE Campus Network • Encrypted Session
          </p>
        </div>
      </aside>
    </>
  );
};
