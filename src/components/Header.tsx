import React from 'react';
import { User } from '../types';
import { useAuth } from '../context/AuthContext';

interface HeaderProps {
  currentUser: User | null;
  onOpenLogin: () => void;
  onLogout: () => void;
  pendingApprovalsCount: number;
  pendingProfileRequestsCount: number;
  mobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  onLogout,
  pendingApprovalsCount,
  pendingProfileRequestsCount,
  mobileMenuOpen,
  onToggleMobileMenu,
  theme,
  onToggleTheme,
}) => {
  const { firebaseUser, isAdmin } = useAuth();

  const displayName =
    currentUser?.name || firebaseUser?.displayName || firebaseUser?.email?.split('@')[0] || 'Scholar';
  const displayEmail = currentUser?.email || firebaseUser?.email || '';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part.charAt(0).toUpperCase())
    .join('');
  const pending = pendingApprovalsCount + pendingProfileRequestsCount;
  const roleLabel = isAdmin ? 'Chief Admin' : 'Student';
  const regChip = isAdmin
    ? 'ADM-REG-2024'
    : currentUser?.studentId || firebaseUser?.uid?.slice(0, 8).toUpperCase() || 'KTU-NODE';

  const getThemeIcon = () => {
    return theme === 'dark' ? 'dark_mode' : 'light_mode';
  };

  return (
    <header className="sticky top-0 z-40 h-16 w-full border-b border-white/[0.07] bg-surface/90 backdrop-blur-xl">
      <div className="flex h-16 items-stretch">
        {/* Cockpit rail — aligns with sidebar width on desktop */}
        <div className="flex w-full shrink-0 items-center justify-between gap-3 px-4 md:w-72 md:border-r md:border-white/[0.06] md:px-5">
          <div className="flex items-center gap-2.5">
            <button
              onClick={onToggleMobileMenu}
              className="rounded-lg p-1.5 text-on-surface-variant transition-colors hover:bg-white/[0.06] hover:text-on-surface md:hidden"
              aria-label="Toggle navigation menu"
            >
              <span className="material-symbols-outlined text-[22px]">
                {mobileMenuOpen ? 'close' : 'menu'}
              </span>
            </button>
            <span className="h-2 w-2 shrink-0 rounded-full bg-primary shadow-[0_0_8px_rgba(76,215,246,0.9)]" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-on-surface">
              System Cockpit
            </span>
          </div>
          <span className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-outline">
            v4.9
          </span>
        </div>

        {/* Brand + institution */}
        <div className="hidden min-w-0 flex-1 items-center gap-3 px-5 md:flex">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-surface-container-high text-lg font-black tracking-tight text-primary shadow-inner">
            B
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-base font-bold tracking-tight text-on-surface">
                BMCE <span className="text-primary">NOVA</span>
              </span>
              <span className="hidden shrink-0 rounded-full border border-primary/20 bg-primary/10 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-primary lg:inline">
                Engineering Core
              </span>
            </div>
            <p className="truncate font-mono text-[10px] uppercase tracking-wider text-outline">
              KTU Autonomous Affiliated · Sasthamcotta
            </p>
          </div>
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-1.5 px-3 sm:gap-2 sm:px-4">
          {isAdmin && (
            <span className="hidden rounded border border-white/10 bg-white/[0.04] px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-outline xl:inline">
              {regChip}
            </span>
          )}

          {isAdmin && pending > 0 && (
            <span className="hidden items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-300 sm:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
              {pending} Pending
            </span>
          )}

          {/* Bell */}
          <button
            className="relative rounded-lg p-2 text-on-surface-variant transition-colors hover:bg-white/[0.06] hover:text-on-surface"
            aria-label="Notifications"
          >
            <span className="material-symbols-outlined text-[20px]">notifications</span>
            {pending > 0 && (
              <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-error" />
            )}
          </button>

          {/* Theme control (wired in theme phase) */}
          <button
            className="hidden rounded-lg p-2 text-on-surface-variant transition-colors hover:bg-white/[0.06] hover:text-on-surface sm:block"
            aria-label="Toggle theme"
            title="Theme switching arrives in the theme phase"
          >
            <span className="material-symbols-outlined text-[20px]">light_mode</span>
          </button>

          {/* User chip */}
          <div className="flex items-center gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.03] py-1 pl-1 pr-1 sm:pr-3">
            {firebaseUser?.photoURL ? (
              <img
                src={firebaseUser.photoURL}
                alt={displayName}
                className="h-8 w-8 rounded-lg object-cover ring-1 ring-white/15"
              />
            ) : (
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-lg font-mono text-[11px] font-bold ring-1 ${
                  isAdmin
                    ? 'bg-purple-500/20 text-purple-200 ring-purple-400/30'
                    : 'bg-primary/15 text-primary ring-primary/30'
                }`}
              >
                {initials || 'N'}
              </div>
            )}
            <div className="hidden min-w-0 sm:block">
              <div className="flex items-center gap-1.5">
                <span className="max-w-[150px] truncate text-xs font-semibold text-on-surface">
                  {displayName}
                </span>
                <span
                  className={`shrink-0 rounded px-1 py-0.5 font-mono text-[8px] font-bold uppercase tracking-wider ${
                    isAdmin
                      ? 'bg-purple-500/20 text-purple-200'
                      : 'bg-primary/15 text-primary'
                  }`}
                >
                  {roleLabel}
                </span>
              </div>
              <p className="max-w-[170px] truncate font-mono text-[10px] text-outline">
                {displayEmail}
              </p>
            </div>
          </div>

          {/* Logout */}
          <button
            onClick={onLogout}
            className="rounded-lg p-2 text-on-surface-variant transition-colors hover:bg-error/10 hover:text-error"
            aria-label="Sign out"
            title={isAdmin ? 'Sign out of administrator session' : 'Sign out'}
          >
            <span className="material-symbols-outlined text-[20px]">logout</span>
          </button>
        </div>
      </div>
    </header>
  );
};
