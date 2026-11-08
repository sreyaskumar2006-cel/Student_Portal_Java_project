import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { User, AcademicRecord, TimetableSlot, StudyMaterial, Classmate, ProfileEditRequest, AcademicRecommendation, ExamNotice } from './types';
import { firestoreService } from './services/firestoreService';
import { Header } from './components/Header';
import { Sidebar, NavTab } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { ProfileView } from './components/ProfileView';
import { TimetableView } from './components/TimetableView';
import { ClassmatesView } from './components/ClassmatesView';
import { StudyResourcesView } from './components/StudyResourcesView';
import { AdminPortalView } from './components/AdminPortalView';
import { SelfImprovementView } from './components/SelfImprovementView';
import { ArchitectureGuideView } from './components/ArchitectureGuideView';
import { LoginPage } from './components/LoginPage';
import { initialAcademicRecord, initialExamNotice, initialClassmates, initialRecommendations } from '../server/initialData';
import { ShieldAlert } from 'lucide-react';

function MainApp() {
  const { userProfile, firebaseUser, isAdmin, logout, isLoading: authLoading } = useAuth();

  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  // Loading state
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#070b14] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-cyan-500/30 border-t-cyan-400 rounded-full animate-spin" />
          <span className="text-xs text-slate-400 font-mono tracking-wider">
            Loading BMCE College Portal...
          </span>
        </div>
      </div>
    );
  }

  // 1. Unauthenticated State: Show ONLY the dedicated full-screen LoginPage (No sidebar!)
  if (!firebaseUser && !userProfile) {
    return <LoginPage />;
  }

  // 2. Authenticated State: User is logged in with live profile reactivity
  const [liveUserProfile, setLiveUserProfile] = useState<User | null>(userProfile);
  useEffect(() => {
    setLiveUserProfile(userProfile);
  }, [userProfile]);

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

  // Real-time student profile status watcher (Invalidates active student session immediately if account is frozen or removed)
  useEffect(() => {
    if (isAdmin || (!firebaseUser && !userProfile)) return;
    const targetUid = firebaseUser?.uid || userProfile?.id;
    if (!targetUid) return;

    // Listen to real-time changes on user's profile document
    const unsub = firestoreService.listenToUserProfile(targetUid, (liveUser) => {
      if (liveUser) {
        sessionStorage.setItem('bmce_active_user_session', JSON.stringify(liveUser));
        setLiveUserProfile(liveUser);
      }
    });

    return () => unsub();
  }, [isAdmin, firebaseUser, userProfile]);

  // Enforce access control: Non-admin users with FROZEN, PENDING, or REJECTED status must not view student panel
  if (!isAdmin && activeUser.status === 'FROZEN') {
    return (
      <div className="min-h-screen bg-[#070b14] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#0c1324] border border-cyan-500/50 rounded-2xl p-6 text-center space-y-4 shadow-2xl animate-in fade-in duration-300">
          <div className="w-14 h-14 rounded-2xl bg-cyan-950/80 border border-cyan-500/50 text-cyan-400 flex items-center justify-center mx-auto text-2xl font-bold shadow-lg shadow-cyan-500/20">
            ❄
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest bg-cyan-950 px-2.5 py-0.5 rounded-full border border-cyan-800">
              Account Temporarily Restricted
            </span>
            <h2 className="text-xl font-extrabold text-white">
              Student Account Frozen
            </h2>
          </div>
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 text-xs text-slate-300 space-y-2 text-left">
            <div>
              <span className="text-slate-500 text-[10px] uppercase block font-semibold">Student Roll ID:</span>
              <span className="font-mono text-cyan-300 font-bold">{activeUser.studentId || activeUser.id}</span>
            </div>
            <div>
              <span className="text-slate-500 text-[10px] uppercase block font-semibold">Administrative Restriction Reason:</span>
              <p className="text-rose-300 font-medium mt-0.5 leading-relaxed">
                "{activeUser.freezeReason || 'Suspicious, misleading, or unverified registration activity detected. Account placed on temporary administrative hold pending inquiry.'}"
              </p>
            </div>
            {activeUser.frozenAt && (
              <div className="text-[10px] text-slate-500 pt-1 border-t border-slate-800">
                Action Effective: {new Date(activeUser.frozenAt).toLocaleString()}
              </div>
            )}
          </div>
          <div className="text-xs text-slate-400 text-left bg-cyan-950/20 border border-cyan-900/30 p-3 rounded-lg leading-relaxed">
            <strong className="text-white">Required Next Step:</strong> Please contact the College Academic Cell or Admissions Office with your KTU student verification documents to request account clearance.
            <div className="mt-1 font-mono text-cyan-300 text-[11px]">
              Email: admissions@bmce.ac.in • Helpline: +91 7593933552
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-slate-950 font-bold rounded-xl text-xs uppercase tracking-wider transition"
          >
            Sign Out & Return to Login
          </button>
        </div>
      </div>
    );
  }

  // Enforce access control: Non-admin users with PENDING or REJECTED status must not view student panel
  if (!isAdmin && (activeUser.status === 'PENDING' || activeUser.status === 'REJECTED')) {
    return (
      <div className="min-h-screen bg-[#070b14] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#0c1324] border border-amber-500/40 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
          <div className="w-12 h-12 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto text-xl font-bold">
            !
          </div>
          <h2 className="text-lg font-bold text-white">
            {activeUser.status === 'PENDING' ? 'Account Awaiting Approval' : 'Account Registration Status'}
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            {activeUser.status === 'PENDING'
              ? `Your registration for Student ID ${activeUser.studentId || ''} is currently under verification by the Academic Administrator. Once approved, you will receive an activation email.`
              : activeUser.rejectionReason
              ? `Your application was not approved: "${activeUser.rejectionReason}". Please contact admissions@bmce.ac.in.`
              : 'Your registration application was not approved. Please contact the admissions office at admissions@bmce.ac.in.'}
          </p>
          <button
            onClick={logout}
            className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold transition"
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
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-slate-950">
      {/* Top Header */}
      <Header
        currentUser={activeUser}
        onOpenLogin={() => {}}
        onLogout={logout}
        pendingApprovalsCount={pendingApprovalsCount}
        pendingProfileRequestsCount={pendingProfileRequestsCount}
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={() => setMobileMenuOpen(prev => !prev)}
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
        <main className="flex-1 p-3 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full overflow-x-hidden min-h-[calc(100vh-5.5rem)]">
          {/* ADMIN PAGE (Only for verified Administrator) */}
          {isAdmin && (
            <>
              {currentTab === 'admin-portal' ? (
                <AdminPortalView
                  students={students}
                  requests={requests}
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
              {currentTab === 'admin-portal' ? (
                <div className="p-8 bg-[#0c1324] border border-rose-500/40 rounded-2xl text-center space-y-4 max-w-lg mx-auto my-12">
                  <ShieldAlert className="w-12 h-12 text-rose-400 mx-auto" />
                  <h2 className="text-xl font-bold text-white">403 Forbidden: Administrator Access Only</h2>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Your account is registered as a Student. Administrative approval workflows, user records, and database verification are restricted to authorized college administrators.
                  </p>
                  <button
                    onClick={() => setCurrentTab('dashboard')}
                    className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition"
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
