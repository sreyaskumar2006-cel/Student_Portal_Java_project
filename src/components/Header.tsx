import React from 'react';
import { User } from '../types';
import { ShieldCheck, LogOut, School, Menu, X, Database, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface HeaderProps {
  currentUser: User | null;
  onOpenLogin: () => void;
  onLogout: () => void;
  pendingApprovalsCount: number;
  pendingProfileRequestsCount: number;
  mobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  onOpenLogin,
  onLogout,
  pendingApprovalsCount,
  pendingProfileRequestsCount,
  mobileMenuOpen,
  onToggleMobileMenu,
}) => {
  const { firebaseUser, isAdmin } = useAuth();

  return (
    <header className="sticky top-0 z-40 bg-[#0a0f1d]/95 backdrop-blur-md border-b border-cyan-900/30 text-white">
      {/* College Super-Banner */}
      <div className="bg-gradient-to-r from-cyan-950/90 via-slate-900 to-indigo-950/90 px-3 sm:px-6 py-1.5 border-b border-cyan-800/20 text-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <School className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span className="font-semibold tracking-wide text-slate-200 truncate">
            BASELIOS MATHEWS II COLLEGE OF ENGINEERING
          </span>
          <span className="hidden lg:inline text-slate-400">• Sasthamcotta, Kollam, Kerala</span>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Live Academic Cloud indicator */}
          <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-800/50">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <Database className="w-3 h-3" />
            <span className="font-medium hidden sm:inline">Academic Cloud Live</span>
          </div>

          {/* Privacy & Security Badge */}
          <div className="flex items-center gap-1 text-[11px] text-cyan-300 bg-cyan-950/60 px-2 py-0.5 rounded-full border border-cyan-800/50">
            <Lock className="w-3 h-3 text-cyan-400" />
            <span className="hidden sm:inline">Role-Based Privacy Enforced</span>
          </div>
        </div>
      </div>

      {/* Main Header Bar */}
      <div className="px-3 sm:px-6 py-3 flex items-center justify-between gap-3">
        {/* Brand & Mobile Hamburger */}
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleMobileMenu}
            className="md:hidden p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-gradient-to-tr from-cyan-600 to-blue-500 flex items-center justify-center shadow-lg shadow-cyan-500/20 font-black tracking-widest text-base sm:text-lg text-white shrink-0">
            N
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-lg sm:text-xl tracking-wider text-white">NOVA</span>
              <span
                className={`text-[10px] sm:text-xs uppercase tracking-wider font-bold px-2 py-0.5 rounded-full border ${
                  isAdmin
                    ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                    : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30'
                }`}
              >
                {isAdmin ? 'Administrator Page' : 'Student Portal'}
              </span>
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-400 hidden sm:block truncate">
              BMCE Real-Time Role-Based Campus Management System
            </p>
          </div>
        </div>

        {/* User Info & Actions */}
        <div className="flex items-center gap-2 sm:gap-4">
          {/* Admin Action Badge (Only for verified admin) */}
          {isAdmin && (pendingApprovalsCount > 0 || pendingProfileRequestsCount > 0) && (
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 bg-amber-500/20 border border-amber-500/40 rounded-lg text-amber-300 text-xs">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
              <span>{pendingApprovalsCount + pendingProfileRequestsCount} Verification Items</span>
            </div>
          )}

          {/* User Info & Actions: Prominent Log Out button placed where Portal Sign In was */}
          <div className="flex items-center gap-2.5">
            <div className="text-right hidden sm:block">
              <div className="text-xs sm:text-sm font-semibold text-slate-100 flex items-center gap-1.5 justify-end">
                <span className="truncate max-w-[150px]">
                  {currentUser?.name || firebaseUser?.displayName || 'User'}
                </span>
                {isAdmin ? (
                  <span className="text-[9px] bg-purple-500/30 text-purple-200 border border-purple-500/40 px-1.5 py-0.2 rounded font-mono font-bold">
                    ADMIN
                  </span>
                ) : (
                  <span className="text-[9px] bg-cyan-500/30 text-cyan-200 border border-cyan-500/40 px-1.5 py-0.2 rounded font-mono font-bold">
                    STUDENT
                  </span>
                )}
              </div>
              <div className="text-[10px] text-slate-400 font-mono truncate max-w-[160px]">
                {currentUser?.email || firebaseUser?.email || ''}
              </div>
            </div>

            {firebaseUser?.photoURL ? (
              <img
                src={firebaseUser.photoURL}
                alt="Avatar"
                className="w-8 h-8 rounded-full ring-2 ring-cyan-500/40"
              />
            ) : (
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ring-2 shadow-md ${
                  isAdmin
                    ? 'bg-gradient-to-br from-purple-500 to-indigo-600 text-white ring-purple-500/40'
                    : 'bg-gradient-to-br from-cyan-500 to-indigo-600 text-slate-950 ring-cyan-500/40'
                }`}
              >
                {(currentUser?.name || currentUser?.email || 'U').charAt(0).toUpperCase()}
              </div>
            )}

            {/* Log Out button replacing Portal Sign In at the top */}
            <button
              onClick={onLogout}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer border ${
                isAdmin
                  ? 'bg-rose-950/80 hover:bg-rose-900 border-rose-500/50 hover:border-rose-400 text-rose-200 hover:text-white shadow-rose-950/50'
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300 hover:text-rose-300'
              }`}
              title={isAdmin ? 'Sign out of Administrator Session' : 'Sign out of Portal'}
            >
              <LogOut className="w-3.5 h-3.5 text-rose-400" />
              <span>{isAdmin ? 'Log Out Admin' : 'Sign Out'}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
