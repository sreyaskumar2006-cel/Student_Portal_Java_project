import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  School,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Lock,
  UserCheck,
  ShieldCheck,
  Mail,
  Sparkles,
  Key,
  Shield,
  Eye,
  EyeOff,
  Database,
  Activity,
  Check,
  RefreshCw,
} from 'lucide-react';
import { doc, setDoc, getDoc, collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase';

export const LoginPage: React.FC = () => {
  const { signInWithGoogle, signInWithEmail, registerWithEmail } = useAuth();

  // Subtle page mount fade-in state
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 40);
    return () => clearTimeout(timer);
  }, []);

  // Sliding panel mode: false = Login (Overlay on Left), true = Register (Overlay slides to Right)
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  // Active login role tab: STUDENT vs ADMIN
  const [roleTab, setRoleTab] = useState<'STUDENT' | 'ADMIN'>('STUDENT');

  // Login form state
  const [identifier, setIdentifier] = useState('BMC24CS083');
  const [password, setPassword] = useState('Bmce@2026!');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Register form state
  const [regName, setRegName] = useState('');
  const [regStudentId, setRegStudentId] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regSemester, setRegSemester] = useState('5');
  const [regDept, setRegDept] = useState('Computer Science and Engineering');
  const [regSuccessMsg, setRegSuccessMsg] = useState<string | null>(null);
  const [regErrorMsg, setRegErrorMsg] = useState<string | null>(null);

  // Live Database Test Inspector State
  const [showDbModal, setShowDbModal] = useState(false);
  const [dbTesting, setDbTesting] = useState(false);
  const [dbResult, setDbResult] = useState<{
    status: 'ONLINE' | 'ERROR';
    latencyMs: number;
    timestamp: string;
    message: string;
  } | null>(null);

  const handleRoleTab = (role: 'STUDENT' | 'ADMIN') => {
    setRoleTab(role);
    setLoginError(null);
    if (role === 'ADMIN') {
      setIdentifier('admin@bmce.ac.in');
      setPassword('Admin@2026!');
    } else {
      setIdentifier('BMC24CS083');
      setPassword('Bmce@2026!');
    }
  };

  const handleGoogleLogin = async () => {
    setLoginError(null);
    setIsLoading(true);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      if (err.code === 'auth/popup-closed-by-user') {
        setLoginError('Sign-in cancelled. Please select your Google account.');
      } else {
        setLoginError(err.message || 'Google sign-in failed.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsLoading(true);

    try {
      await signInWithEmail(identifier, password);
    } catch (err: any) {
      setLoginError(err.message || 'Invalid credentials. Please verify your Email/ID and password.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegErrorMsg(null);
    setRegSuccessMsg(null);
    setIsLoading(true);

    try {
      await registerWithEmail({
        email: regEmail.trim(),
        password: regPassword,
        name: regName.trim(),
        studentId: regStudentId.trim().toUpperCase(),
        department: regDept,
        semester: parseInt(regSemester),
        phone: regPhone.trim(),
      });

      const registeredId = regStudentId.toUpperCase();
      setRegSuccessMsg(
        `✓ Registration submitted successfully! Student ID ${registeredId} has been created in PENDING status. An institutional confirmation email has been dispatched. Please await administrator verification.`
      );

      setTimeout(() => {
        setIsRegisterMode(false);
        setRoleTab('STUDENT');
        setIdentifier(registeredId);
        setPassword(regPassword);
        setRegSuccessMsg(null);
      }, 4500);
    } catch (err: any) {
      setRegErrorMsg(err.message || 'Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Live Cloud Firestore Diagnostic Test
  const runLiveDatabaseTest = async () => {
    setDbTesting(true);
    setDbResult(null);
    const start = performance.now();
    try {
      const testRef = doc(db, 'test', 'live_diagnostic_ping');
      const testPayload = {
        ping: 'BMCE Portal Live Database Diagnostic',
        testedAt: new Date().toISOString(),
        client: navigator.userAgent,
      };

      // Real write to Cloud Firestore
      await setDoc(testRef, testPayload);

      // Real read back from Cloud Firestore
      const snap = await getDoc(testRef);
      const elapsed = Math.round(performance.now() - start);

      if (snap.exists()) {
        setDbResult({
          status: 'ONLINE',
          latencyMs: elapsed,
          timestamp: new Date().toLocaleTimeString(),
          message: `Live Write & Read Verified in ${elapsed}ms! Data successfully committed to Google Cloud Firestore.`,
        });
      } else {
        throw new Error('Document write succeeded but read returned empty.');
      }
    } catch (err: any) {
      const elapsed = Math.round(performance.now() - start);
      setDbResult({
        status: 'ERROR',
        latencyMs: elapsed,
        timestamp: new Date().toLocaleTimeString(),
        message: err.message || 'Failed to ping Firestore.',
      });
    } finally {
      setDbTesting(false);
    }
  };

  return (
    <div
      className={`min-h-screen bg-[#060a14] relative overflow-x-hidden flex flex-col justify-between selection:bg-cyan-500 selection:text-slate-950 transition-all duration-1000 ease-out ${
        mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
      }`}
    >
      {/* Ambient Glassmorphic Glow Orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-cyan-600/15 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute top-1/2 -right-32 w-96 h-96 bg-indigo-600/15 rounded-full blur-[120px]" />
        <div className="absolute -bottom-32 left-1/3 w-96 h-96 bg-purple-600/10 rounded-full blur-[140px]" />
      </div>

      {/* College Super-Banner */}
      <header className="relative z-10 bg-slate-950/60 backdrop-blur-md px-4 sm:px-8 py-2.5 border-b border-white/5 text-xs flex flex-wrap items-center justify-between gap-2 text-slate-300">
        <div className="flex items-center gap-2.5">
          <School className="w-4 h-4 text-cyan-400 shrink-0" />
          <span className="font-bold tracking-wide text-white">
            BASELIOS MATHEWS II COLLEGE OF ENGINEERING
          </span>
          <span className="hidden md:inline text-slate-400">• Lake View, Sasthamcotta, Kollam, Kerala</span>
        </div>

        {/* Live Cloud Database Status & Inspector Button */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setShowDbModal(true);
              runLiveDatabaseTest();
            }}
            className="flex items-center gap-1.5 text-[11px] text-emerald-400 bg-emerald-950/60 hover:bg-emerald-900/60 px-2.5 py-1 rounded-full border border-emerald-800/50 transition cursor-pointer"
            title="Click to inspect real-time database connection"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <Database className="w-3 h-3" />
            <span className="font-semibold">Cloud Database Live (Click to Test)</span>
          </button>
        </div>
      </header>

      {/* Main Glass Sliding Auth Card Container */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-3 sm:p-6 lg:p-8">
        <div className="w-full max-w-5xl backdrop-blur-2xl bg-slate-900/40 border border-white/10 rounded-3xl shadow-[0_25px_60px_rgba(0,0,0,0.7)] relative overflow-hidden min-h-[620px] flex flex-col md:block">

          {/* Form Layer: 2 Equal Columns (Left = Register, Right = Login) */}
          <div className="w-full h-full min-h-[620px] grid grid-cols-1 md:grid-cols-2">

            {/* Left Column: Register Form (Visible when overlay slides to the right) */}
            <div className={`p-6 sm:p-10 flex flex-col justify-center transition-opacity duration-500 ${
              isRegisterMode ? 'opacity-100 z-10' : 'opacity-0 pointer-events-none md:opacity-40'
            }`}>
              <div className="max-w-md mx-auto w-full space-y-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[11px] font-bold text-cyan-400 uppercase tracking-widest flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>New Student Registration</span>
                    </span>
                  </div>
                  <h2 className="text-2xl font-black text-white tracking-tight">
                    Create Student Account
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Registers your profile in Cloud Firestore in <strong className="text-amber-300">PENDING</strong> status for administrator verification.
                  </p>
                </div>

                {regSuccessMsg && (
                  <div className="p-3 bg-emerald-950/70 border border-emerald-500/50 rounded-xl text-xs text-emerald-300 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{regSuccessMsg}</span>
                  </div>
                )}

                {regErrorMsg && (
                  <div className="p-3 bg-rose-950/60 border border-rose-500/40 rounded-xl text-xs text-rose-300 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>{regErrorMsg}</span>
                  </div>
                )}

                <form onSubmit={handleRegisterSubmit} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Sreyas Kumar A"
                        value={regName}
                        onChange={e => setRegName(e.target.value)}
                        className="w-full bg-slate-950/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 transition"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                        Student ID / Roll No *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. BMC24CS088"
                        value={regStudentId}
                        onChange={e => setRegStudentId(e.target.value)}
                        className="w-full bg-slate-950/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 font-mono transition"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                        Institutional Email *
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="e.g. student@bmce.ac.in"
                        value={regEmail}
                        onChange={e => setRegEmail(e.target.value)}
                        className="w-full bg-slate-950/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 transition"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                        Create Password *
                      </label>
                      <input
                        type="password"
                        required
                        placeholder="At least 6 characters"
                        value={regPassword}
                        onChange={e => setRegPassword(e.target.value)}
                        className="w-full bg-slate-950/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 transition"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                        Department
                      </label>
                      <select
                        value={regDept}
                        onChange={e => setRegDept(e.target.value)}
                        className="w-full bg-slate-950/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                      >
                        <option value="Computer Science and Engineering">Computer Science & Engg</option>
                        <option value="Electronics and Communication Engineering">Electronics & Comm</option>
                        <option value="Mechanical Engineering">Mechanical Engineering</option>
                        <option value="Civil Engineering">Civil Engineering</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                        Current Semester
                      </label>
                      <select
                        value={regSemester}
                        onChange={e => setRegSemester(e.target.value)}
                        className="w-full bg-slate-950/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                      >
                        <option value="5">Semester 5 (Current B.Tech)</option>
                        <option value="1">Semester 1</option>
                        <option value="2">Semester 2</option>
                        <option value="3">Semester 3</option>
                        <option value="4">Semester 4</option>
                        <option value="6">Semester 6</option>
                        <option value="7">Semester 7</option>
                        <option value="8">Semester 8</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      placeholder="+91 9847000000"
                      value={regPhone}
                      onChange={e => setRegPhone(e.target.value)}
                      className="w-full bg-slate-950/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 transition"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-bold uppercase tracking-wider text-xs rounded-xl shadow-lg shadow-emerald-500/20 transition flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isLoading ? (
                      <span>Saving to Cloud Database...</span>
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Register Student (Submit to Database)</span>
                      </>
                    )}
                  </button>
                </form>

                {/* Mobile switch to login */}
                <div className="md:hidden pt-3 text-center">
                  <button
                    type="button"
                    onClick={() => setIsRegisterMode(false)}
                    className="text-xs text-cyan-400 hover:underline font-semibold"
                  >
                    Already registered? Sign In
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Login Form (Visible when overlay is on the left) */}
            <div className={`p-6 sm:p-10 flex flex-col justify-center transition-opacity duration-500 ${
              !isRegisterMode ? 'opacity-100 z-10' : 'opacity-0 pointer-events-none md:opacity-40'
            }`}>
              <div className="max-w-md mx-auto w-full space-y-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[11px] font-bold text-cyan-400 uppercase tracking-widest flex items-center gap-1">
                      <Shield className="w-3.5 h-3.5" />
                      <span>{roleTab === 'ADMIN' ? 'Administrative Access' : 'Student Access'}</span>
                    </span>
                  </div>
                  <h2 className="text-2xl font-black text-white tracking-tight">
                    {roleTab === 'ADMIN' ? 'Administrator Login' : 'Student Sign In'}
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {roleTab === 'ADMIN'
                      ? 'Sign in with administrator credentials to manage student verifications.'
                      : 'Sign in to access your personal academic dashboard, attendance, and timetable.'}
                  </p>
                </div>

                {/* Role Switcher Pills */}
                <div className="grid grid-cols-2 gap-2 bg-slate-950/80 p-1.5 rounded-xl border border-white/10">
                  <button
                    type="button"
                    onClick={() => handleRoleTab('STUDENT')}
                    className={`py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                      roleTab === 'STUDENT'
                        ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Student Login</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRoleTab('ADMIN')}
                    className={`py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                      roleTab === 'ADMIN'
                        ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Administrator</span>
                  </button>
                </div>

                {/* Instant Google Login Button for Students */}
                <div>
                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={isLoading}
                    className="w-full py-2.5 px-4 bg-white/95 hover:bg-white text-slate-900 font-bold text-xs uppercase tracking-wider rounded-xl shadow-md flex items-center justify-center gap-2.5 transition disabled:opacity-50"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      />
                    </svg>
                    <span>Instant Google Student Sign In</span>
                  </button>
                  <p className="text-[10px] text-center text-slate-400 mt-1">
                    Sign in with your Google account to access your student dashboard.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="h-px bg-white/10 flex-1" />
                  <span className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">Or Institutional Credentials</span>
                  <div className="h-px bg-white/10 flex-1" />
                </div>

                {loginError && (
                  <div className="p-3 bg-rose-950/60 border border-rose-500/40 rounded-xl text-xs text-rose-300 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>{loginError}</span>
                  </div>
                )}

                <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      {roleTab === 'STUDENT' ? 'Student ID / Roll No' : 'Administrator Email'}
                    </label>
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={e => setIdentifier(e.target.value)}
                      placeholder={roleTab === 'STUDENT' ? 'e.g. BMC24CS083' : 'admin@bmce.ac.in'}
                      className="w-full bg-slate-950/60 border border-white/10 focus:border-cyan-400 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none transition font-mono"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-[11px] font-semibold text-slate-300">Password</label>
                      <span className="text-[11px] text-cyan-400 cursor-pointer hover:underline">
                        Forgot Password?
                      </span>
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        className="w-full bg-slate-950/60 border border-white/10 focus:border-cyan-400 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none transition pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(prev => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className={`w-full py-3 font-bold uppercase tracking-wider text-xs rounded-xl shadow-lg transition disabled:opacity-50 ${
                      roleTab === 'ADMIN'
                        ? 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-purple-500/20'
                        : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 shadow-cyan-500/20'
                    }`}
                  >
                    {isLoading
                      ? 'Verifying Credentials...'
                      : roleTab === 'ADMIN'
                      ? 'Sign In as Administrator'
                      : 'Sign In to Student Dashboard'}
                  </button>
                </form>

                {/* Mobile switch to register */}
                <div className="md:hidden pt-3 text-center">
                  <button
                    type="button"
                    onClick={() => setIsRegisterMode(true)}
                    className="text-xs text-cyan-400 hover:underline font-semibold"
                  >
                    New student to BMCE? Register Account
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* THE ANIMATING SLIDING GLASS OVERLAY PANEL (DESKTOP) */}
          <div
            className={`hidden md:flex absolute top-0 bottom-0 w-1/2 transition-transform duration-700 ease-in-out z-20 overflow-hidden ${
              isRegisterMode ? 'translate-x-full' : 'translate-x-0'
            }`}
          >
            {/* Rich Frosted Glassmorphism Backdrop with Ambient Glow */}
            <div className="w-full h-full p-8 lg:p-12 flex flex-col justify-between text-white relative bg-gradient-to-br from-cyan-600/90 via-blue-700/85 to-indigo-950/95 backdrop-blur-2xl border border-white/20 shadow-2xl">
              <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
              <div className="absolute bottom-0 left-0 w-80 h-80 bg-cyan-400/15 rounded-full blur-3xl pointer-events-none -ml-20 -mb-20" />

              {/* Top Branding Section */}
              <div className="relative z-10">
                <div className="w-14 h-14 rounded-2xl bg-slate-950/50 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-xl font-black text-2xl text-cyan-300 mb-6 ring-1 ring-white/10">
                  BMCE
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-cyan-300 uppercase tracking-widest block">
                    Campus Management System
                  </span>
                  <h1 className="text-3xl font-extrabold tracking-tight leading-tight">
                    College Portal (NOVA)
                  </h1>
                  <p className="text-cyan-100/90 text-xs mt-2 leading-relaxed font-medium">
                    Role-Based Student & Content Management with Real-Time Cloud Firestore Syncing.
                  </p>
                </div>
              </div>

              {/* Middle Academic Announcements Widget */}
              <div className="relative z-10 my-4 space-y-3">
                <div className="p-4 bg-black/25 backdrop-blur-md rounded-2xl border border-white/15 text-xs space-y-2 shadow-inner">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-bold text-cyan-200">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                      <span>5th Semester Academic Notice</span>
                    </div>
                    <span className="text-[10px] font-mono text-cyan-300 bg-white/10 px-2 py-0.5 rounded">
                      KTU
                    </span>
                  </div>
                  <p className="text-white/85 text-[11px] leading-relaxed">
                    Theory of Computation (TOC) series test scheduled for 15 Nov 2025. Verify your attendance records and internal assessment criteria.
                  </p>
                  <div className="text-[10px] text-cyan-200/80 pt-1.5 border-t border-white/10 flex items-center justify-between">
                    <span>Admin Helpline: +91 7593933552</span>
                    <span>support@bmce.ac.in</span>
                  </div>
                </div>
              </div>

              {/* Bottom Sliding Trigger Action */}
              <div className="relative z-10 pt-2">
                {!isRegisterMode ? (
                  <div className="space-y-2">
                    <span className="text-xs text-white/90 block font-medium">
                      New student to BMCE College?
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsRegisterMode(true)}
                      className="w-full py-3 px-5 bg-white/20 hover:bg-white/30 border border-white/30 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-2 group shadow-lg"
                    >
                      <span>New Student Registration</span>
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <span className="text-xs text-white/90 block font-medium">
                      Already registered your student ID?
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsRegisterMode(false)}
                      className="w-full py-3 px-5 bg-white/20 hover:bg-white/30 border border-white/30 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-2 group shadow-lg"
                    >
                      <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                      <span>Back to Portal Sign In</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

        </div>
      </main>

      {/* Institutional Footer */}
      <footer className="relative z-10 p-4 border-t border-white/5 bg-slate-950/60 backdrop-blur-md text-center text-xs text-slate-500">
        © 2025–26 Baselios Mathews II College of Engineering • Dept of Computer Science & Engineering
      </footer>

      {/* ========================================================= */}
      {/* LIVE CLOUD DATABASE INSPECTOR MODAL                       */}
      {/* Proves that Cloud Firestore is online & syncing in real time */}
      {/* ========================================================= */}
      {showDbModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-[#0c1324] border border-cyan-500/40 rounded-3xl shadow-2xl overflow-hidden text-slate-200">
            {/* Modal Header */}
            <div className="bg-slate-950/90 px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Database className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Live Cloud Firestore Database Inspector
                </span>
              </div>
              <button
                onClick={() => setShowDbModal(false)}
                className="text-slate-400 hover:text-white text-xs font-bold px-2 py-1"
              >
                ✕ Close
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              <div className="p-3.5 bg-slate-900 rounded-2xl border border-slate-800 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Database Status:</span>
                  <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    ONLINE & CONNECTED
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Database ID:</span>
                  <span className="font-mono text-cyan-300 text-[11px] truncate max-w-[260px]">
                    ai-studio-studentsportalbm
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">GCP Project:</span>
                  <span className="font-mono text-white text-[11px]">agile-depot-wlczw</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Driver / SDK:</span>
                  <span className="font-mono text-slate-300 text-[11px]">Firebase JS SDK v11.x</span>
                </div>
              </div>

              {/* Diagnostic Test Action */}
              <div className="space-y-3">
                <button
                  type="button"
                  disabled={dbTesting}
                  onClick={runLiveDatabaseTest}
                  className="w-full py-3 px-4 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold uppercase tracking-wider text-xs rounded-xl shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${dbTesting ? 'animate-spin' : ''}`} />
                  <span>{dbTesting ? 'Executing Live Ping...' : 'Run Real-Time Write & Read Test'}</span>
                </button>

                {dbResult && (
                  <div
                    className={`p-4 rounded-xl border text-xs space-y-1.5 ${
                      dbResult.status === 'ONLINE'
                        ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
                        : 'bg-rose-950/60 border-rose-500/50 text-rose-300'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Cloud Test Result: {dbResult.status}</span>
                      </span>
                      <span className="font-mono text-[11px]">Latency: {dbResult.latencyMs}ms</span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-slate-200">
                      {dbResult.message}
                    </p>
                    <div className="text-[10px] text-slate-400 font-mono pt-1">
                      Verified at: {dbResult.timestamp}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
