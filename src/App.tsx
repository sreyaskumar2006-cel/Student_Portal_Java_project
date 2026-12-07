import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { User, AcademicRecord, TimetableSlot, StudyMaterial, Classmate, ProfileEditRequest, AcademicRecommendation, ExamNotice, Announcement } from './types';
import { firestoreService } from './services/firestoreService';
import { contentService } from './services/contentService';
import { Header } from './components/Header';
import { Sidebar, NavTab } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { ProfileView } from './components/ProfileView';
import { TimetableView } from './components/TimetableView';
import { ClassmatesView } from './components/ClassmatesView';
import { StudyResourcesView } from './components/StudyResourcesView';
import { AdminPortalView, AdminPortalTab } from './components/AdminPortalView';
import { ContentStudioView } from './components/content-studio/ContentStudioView';
import { SelfImprovementView } from './components/SelfImprovementView';
import { ArchitectureGuideView } from './components/ArchitectureGuideView';
import { LoginPage } from './components/LoginPage';
import { initialAcademicRecord, initialExamNotice, initialClassmates, initialRecommendations } from '../server/initialData';
import { ShieldAlert } from 'lucide-react';

const ADMIN_TAB_BY_NAV: Partial<Record<NavTab, AdminPortalTab>> = {
  'admin-portal': 'APPROVALS',
  'admin-approvals': 'APPROVALS',
  'admin-students': 'STUDENTS',
  'admin-audit': 'AUDIT_LOGS',
  'admin-email': 'EMAIL_LOGS',
};

function MainApp() {
  const { userProfile, firebaseUser, isAdmin, logout, isLoading: authLoading } = useAuth();

  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
      setTheme(savedTheme as 'light' | 'dark');
    } else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      setTheme(prefersDark ? 'dark' : 'light');
    }
  }, []);

  // Real-time Firestore state
  const [students, setStudents] = useState<User[]>([]);
  const [academicRecord, setAcademicRecord] = useState<AcademicRecord>(initialAcademicRecord);
  const [examNotice, setExamNotice] = useState<ExamNotice>(initialExamNotice);
  const [timetable, setTimetable] = useState<TimetableSlot[]>([]);
  const [classmates, setClassmates] = useState<Classmate[]>(initialClassmates);
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [requests, setRequests] = useState<ProfileEditRequest[]>([]);
  const [recommendations, setRecommendations] = useState<AcademicRecommendation[]>(initialRecommendations);

  // Set default view based on real role
  useEffect(() => {
    if (isAdmin) {
      setCurrentTab('admin-portal');
    } else {
      setCurrentTab('dashboard');
    }
  }, [isAdmin]);

  // Real-time Listeners with Strict Privacy Scoping
  useEffect(() => {
    // 1. Timetable (Public Read)
    const unsubTimetable = firestoreService.listenToTimetable((liveSlots) => {
      setTimetable(liveSlots);
    });

    // 2. Study Materials (Public Read)
    const unsubMaterials = firestoreService.listenToMaterials((liveMaterials) => {
      setMaterials(liveMaterials);
    });

    // 3. Admin-Only Streams vs Student Private Streams
    let unsubStudents = () => {};
    let unsubAllRequests = () => {};
    let unsubStudentRequests = () => {};

    if (isAdmin) {
      // Admin reads full student directory and all verification requests
      unsubStudents = firestoreService.listenToAllStudents((liveStudents) => {
        setStudents(liveStudents);
      });

      unsubAllRequests = firestoreService.listenToAllProfileRequests((liveRequests) => {
        setRequests(liveRequests);
      });
    } else if (firebaseUser || userProfile) {
      // Student reads ONLY their own requests (Strict Privacy)
      const targetId = firebaseUser?.uid || userProfile?.id || '';
      if (targetId) {
        unsubStudentRequests = firestoreService.listenToStudentRequests(targetId, (myRequests) => {
          setRequests(myRequests);
        });
      }
    }

    return () => {
      unsubTimetable();
      unsubMaterials();
      unsubStudents();
      unsubAllRequests();
      unsubStudentRequests();
    };
  }, [isAdmin, firebaseUser, userProfile]);

  // Live profile mirror + real-time watcher.
  // NOTE: these hooks must run before any early return to keep hook order stable.
  const [liveUserProfile, setLiveUserProfile] = useState<User | null>(userProfile);

  useEffect(() => {
    setLiveUserProfile(userProfile);
  }, [userProfile]);

  useEffect(() => {
    if (isAdmin || (!firebaseUser && !userProfile)) return;
    const targetUid = firebaseUser?.uid || userProfile?.id;
    if (!targetUid) return;

    const unsub = firestoreService.listenToUserProfile(targetUid, (liveUser) => {
      if (liveUser) {
        sessionStorage.setItem('bmce_active_user_session', JSON.stringify(liveUser));
        setLiveUserProfile(liveUser);
      }
    });

    return () => unsub();
  }, [isAdmin, firebaseUser, userProfile]);

  // Live published announcements for the student cockpit (semester-scoped)
  const [studentAnnouncements, setStudentAnnouncements] = useState<Announcement[]>([]);

  useEffect(() => {
    if (isAdmin) {
      setStudentAnnouncements([]);
      return;
    }
    const semester = liveUserProfile?.semester ?? userProfile?.semester ?? 5;
    const unsubscribe = contentService.listenAnnouncements({ semester }, list => {
      const now = Date.now();
      setStudentAnnouncements(
        list.filter(item => {
          const when = Date.parse(item.publishAt);
          return Number.isNaN(when) || when <= now;
        })
      );
    });
    return () => unsubscribe();
  }, [isAdmin, liveUserProfile?.semester, userProfile?.semester]);

  // Loading state
  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-outline">
            Initializing Cockpit…
          </span>
        </div>
      </div>
    );
  }

  // 1. Unauthenticated State: Show ONLY the dedicated full-screen LoginPage (No sidebar!)
  if (!firebaseUser && !userProfile) {
    return <LoginPage />;
  }

  // 2. Authenticated State: user is logged in with live profile reactivity
  const activeUser: User = liveUserProfile || userProfile || {
    id: firebaseUser?.uid || 'usr_guest',
    studentId: 'BMC24CS083',
    name: firebaseUser?.displayName || firebaseUser?.email?.split('@')[0] || 'Student',
    email: firebaseUser?.email || '',
    role: isAdmin ? 'ADMIN' : 'STUDENT',
    status: 'ACTIVE',
    department: 'Computer Science and Engineering',
    semester: 5,
    rollNo: 41,
    phone: '+91 7593933552',
    address: 'Lake View, Sasthamcotta, Kollam, Kerala',
    enrolledDate: '2022-08-10',
  };

  // Enforce access control: Non-admin users with FROZEN, PENDING, or REJECTED status must not view student panel
  if (!isAdmin && activeUser.status === 'FROZEN') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface p-4">
        <div className="glass-card w-full max-w-md space-y-4 rounded-2xl p-6 text-center shadow-2xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-2xl font-bold text-primary shadow-lg shadow-cyan-500/20">
            ❄
          </div>
          <div className="space-y-1">
            <span className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-primary">
              Account Temporarily Restricted
            </span>
            <h2 className="text-xl font-extrabold text-on-surface">
              Student Account Frozen
            </h2>
          </div>
          <div className="space-y-2 rounded-xl border border-white/[0.07] bg-surface-container/70 p-4 text-left text-xs text-on-surface-variant">
            <div>
              <span className="mb-0.5 block font-mono text-[10px] uppercase text-outline">Student Roll ID:</span>
              <span className="font-mono font-bold text-primary">{activeUser.studentId || activeUser.id}</span>
            </div>
            <div>
              <span className="mb-0.5 block font-mono text-[10px] uppercase text-outline">Administrative Restriction Reason:</span>
              <p className="mt-0.5 font-medium leading-relaxed text-error">
                "{activeUser.freezeReason || 'Suspicious, misleading, or unverified registration activity detected. Account placed on temporary administrative hold pending inquiry.'}"
              </p>
            </div>
            {activeUser.frozenAt && (
              <div className="border-t border-white/[0.06] pt-1 font-mono text-[10px] text-outline">
                Action Effective: {new Date(activeUser.frozenAt).toLocaleString()}
              </div>
            )}
          </div>
          <div className="rounded-lg border border-primary/15 bg-primary/[0.04] p-3 text-left text-xs leading-relaxed text-on-surface-variant">
            <strong className="text-on-surface">Required Next Step:</strong> Please contact the College Academic Cell or Admissions Office with your KTU student verification documents to request account clearance.
            <div className="mt-1 font-mono text-[11px] text-primary">
              Email: admissions@bmce.ac.in • Helpline: +91 7593933552
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full rounded-xl bg-primary-container py-2.5 text-xs font-bold uppercase tracking-wider text-on-primary-container transition hover:bg-primary"
          >
            Sign Out &amp; Return to Login
          </button>
        </div>
      </div>
    );
  }

  // Enforce access control: Non-admin users with PENDING or REJECTED status must not view student panel
  if (!isAdmin && (activeUser.status === 'PENDING' || activeUser.status === 'REJECTED')) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface p-4">
        <div className="glass-card w-full max-w-md space-y-4 rounded-2xl p-6 text-center shadow-2xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/15 text-xl font-bold text-amber-300">
            !
          </div>
          <h2 className="text-lg font-bold text-on-surface">
            {activeUser.status === 'PENDING' ? 'Account Awaiting Approval' : 'Account Registration Status'}
          </h2>
          <p className="text-xs leading-relaxed text-on-surface-variant">
            {activeUser.status === 'PENDING'
              ? `Your registration for Student ID ${activeUser.studentId || ''} is currently under verification by the Academic Administrator. Once approved, you will receive an activation email.`
              : activeUser.rejectionReason
              ? `Your application was not approved: "${activeUser.rejectionReason}". Please contact admissions@bmce.ac.in.`
              : 'Your registration application was not approved. Please contact the admissions office at admissions@bmce.ac.in.'}
          </p>
          <button
            onClick={logout}
            className="w-full rounded-xl border border-white/10 bg-white/[0.05] py-2.5 text-xs font-semibold text-on-surface transition hover:bg-white/[0.09]"
          >
            Return to Login
          </button>
        </div>
      </div>
    );
  }

  const pendingApprovalsCount = students.filter(s => s.role === 'STUDENT' && s.status === 'PENDING').length;
  const pendingProfileRequestsCount = requests.filter(r => r.status === 'PENDING').length;

  return (
    <div className="flex min-h-screen flex-col bg-surface font-sans text-on-surface">
      {/* Top Header */}
      <Header
        currentUser={activeUser}
        onOpenLogin={() => {}}
        onLogout={logout}
        pendingApprovalsCount={pendingApprovalsCount}
        pendingProfileRequestsCount={pendingProfileRequestsCount}
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={() => setMobileMenuOpen(prev => !prev)}
        theme={theme}
        onToggleTheme={() => setTheme(prev => prev === 'light' ? 'dark' : 'light')}
      />

      {/* Main Body */}
      <div className="flex flex-1 relative">
        {/* Responsive Sidebar (Only visible after login!) */}
        <Sidebar
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          isAdmin={isAdmin}
          pendingApprovalsCount={pendingApprovalsCount}
          pendingProfileRequestsCount={pendingProfileRequestsCount}
          mobileMenuOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onLogout={logout}
        />

        {/* Content View Area */}
        <main className="min-h-[calc(100vh-4rem)] w-full flex-1 overflow-x-hidden px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
          {/* ADMIN PAGE (Only for verified Administrator) */}
          {isAdmin && (
            <>
              {currentTab === 'content-studio' ? (
                <ContentStudioView students={students} materials={materials} />
              ) : ADMIN_TAB_BY_NAV[currentTab] ? (
                <AdminPortalView
                  students={students}
                  requests={requests}
                  initialTab={ADMIN_TAB_BY_NAV[currentTab]}
                  onLogout={logout}
                />
              ) : currentTab === 'resources' ? (
                <StudyResourcesView
                  materials={materials}
                  currentRole="ADMIN"
                />
              ) : currentTab === 'timetable' ? (
                <TimetableView slots={timetable} />
              ) : currentTab === 'classmates' ? (
                <ClassmatesView classmates={classmates} />
              ) : currentTab === 'architecture-guide' ? (
                <ArchitectureGuideView />
              ) : (
                <AdminPortalView
                  students={students}
                  requests={requests}
                  onLogout={logout}
                />
              )}
            </>
          )}

          {/* STUDENT PAGE (Only for enrolled students) */}
          {!isAdmin && (
            <>
              {currentTab.startsWith('admin-') || currentTab === 'content-studio' ? (
                <div className="glass-card mx-auto my-12 max-w-lg space-y-4 rounded-2xl border-error/30 p-8 text-center">
                  <ShieldAlert className="mx-auto h-12 w-12 text-error" />
                  <h2 className="text-xl font-bold text-on-surface">403 Forbidden: Administrator Access Only</h2>
                  <p className="text-xs leading-relaxed text-on-surface-variant">
                    Your account is registered as a Student. Administrative approval workflows, user records, and database verification are restricted to authorized college administrators.
                  </p>
                  <button
                    onClick={() => setCurrentTab('dashboard')}
                    className="rounded-lg border border-white/10 bg-white/[0.05] px-5 py-2 text-xs font-semibold text-on-surface transition hover:bg-white/[0.09]"
                  >
                    Return to My Student Dashboard
                  </button>
                </div>
              ) : (
                <>
                  {currentTab === 'dashboard' && (
                    <DashboardView
                      user={activeUser}
                      academic={academicRecord}
                      examNotice={examNotice}
                      onNavigate={setCurrentTab}
                      pendingRequestCount={requests.filter(r => r.status === 'PENDING').length}
                      timetable={timetable}
                      announcements={studentAnnouncements}
                    />
                  )}

                  {currentTab === 'profile' && (
                    <ProfileView
                      user={activeUser}
                      academic={academicRecord}
                      requests={requests}
                    />
                  )}

                  {currentTab === 'timetable' && (
                    <TimetableView slots={timetable} />
                  )}

                  {currentTab === 'classmates' && (
                    <ClassmatesView classmates={classmates} />
                  )}

                  {currentTab === 'resources' && (
                    <StudyResourcesView
                      materials={materials}
                      currentRole="STUDENT"
                    />
                  )}

                  {currentTab === 'self-improvement' && (
                    <SelfImprovementView
                      recommendations={recommendations}
                      academic={academicRecord}
                      onRefreshRecs={() => {}}
                    />
                  )}

                  {currentTab === 'architecture-guide' && (
                    <ArchitectureGuideView />
                  )}
                </>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
