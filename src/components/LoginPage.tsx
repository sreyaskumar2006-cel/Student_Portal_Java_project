import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';

const INPUT_CLS =
  'w-full rounded-lg border border-white/10 bg-surface-dim px-3 py-2 text-sm text-on-surface placeholder-outline/60 transition-all focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary';
const LABEL_CLS =
  'mb-1 block font-mono text-[11px] uppercase tracking-wider text-on-surface-variant';

export const LoginPage: React.FC = () => {
  const { signInWithGoogle, signInWithEmail, registerWithEmail } = useAuth();

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 40);
    return () => clearTimeout(timer);
  }, []);

  // false = Sign In (overlay left), true = Register (overlay slides right)
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [roleTab, setRoleTab] = useState<'STUDENT' | 'ADMIN'>('STUDENT');

  // Sign in
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Registration
  const [regName, setRegName] = useState('');
  const [regStudentId, setRegStudentId] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regSemester, setRegSemester] = useState('5');
  const [regDept, setRegDept] = useState('Computer Science and Engineering');
  const [honorAccepted, setHonorAccepted] = useState(false);
  const [regSuccessMsg, setRegSuccessMsg] = useState<string | null>(null);
  const [regErrorMsg, setRegErrorMsg] = useState<string | null>(null);

  // Live database inspector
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
      setLoginError(
        err.message || 'Invalid credentials. Please verify your Roll Number/Email and passphrase.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegErrorMsg(null);
    setRegSuccessMsg(null);

    if (regPassword.length < 8) {
      setRegErrorMsg('Passphrase must be at least 8 characters.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setRegErrorMsg('Passphrases do not match. Please re-enter them.');
      return;
    }
    if (!honorAccepted) {
      setRegErrorMsg('Please accept the BMCE Academic Honor Code to continue.');
      return;
    }

    setIsLoading(true);
    try {
      await registerWithEmail({
        email: regEmail.trim(),
        password: regPassword,
        name: regName.trim(),
        studentId: regStudentId.trim().toUpperCase(),
        department: regDept,
        semester: parseInt(regSemester, 10),
        phone: regPhone.trim(),
      });

      const registeredId = regStudentId.trim().toUpperCase();
      setRegSuccessMsg(
        `Registration submitted. ${registeredId} is queued under PENDING status awaiting HOD and Academic Admin clearance.`
      );

      setTimeout(() => {
        setIsRegisterMode(false);
        setRoleTab('STUDENT');
        setIdentifier(registeredId);
        setPassword('');
        setRegSuccessMsg(null);
      }, 4500);
    } catch (err: any) {
      setRegErrorMsg(err.message || 'Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const runLiveDatabaseTest = async () => {
    setDbTesting(true);
    setDbResult(null);
    const start = performance.now();
    try {
      const testRef = doc(db, 'test', 'live_diagnostic_ping');
      await setDoc(testRef, {
        ping: 'BMCE NOVA live database diagnostic',
        testedAt: new Date().toISOString(),
        client: navigator.userAgent,
      });
      const snap = await getDoc(testRef);
      const elapsed = Math.round(performance.now() - start);
      if (!snap.exists()) throw new Error('Document write succeeded but read returned empty.');
      setDbResult({
        status: 'ONLINE',
        latencyMs: elapsed,
        timestamp: new Date().toLocaleTimeString(),
        message: `Live write & read verified in ${elapsed}ms. Data committed to Cloud Firestore.`,
      });
    } catch (err: any) {
      const elapsed = Math.round(performance.now() - start);
      setDbResult({
        status: 'ERROR',
        latencyMs: elapsed,
        timestamp: new Date().toLocaleTimeString(),
        message: err.message || 'Failed to reach Firestore.',
      });
    } finally {
      setDbTesting(false);
    }
  };

  const openDbInspector = () => {
    setShowDbModal(true);
    runLiveDatabaseTest();
  };

  return (
    <div
      className={`relative flex min-h-screen flex-col overflow-x-hidden bg-surface font-body-md text-body-md text-on-surface transition-all duration-700 ease-out ${
        mounted ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
      }`}
    >
      {/* Atmospheric aurora backdrop */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-cyan-500/10 blur-[130px]" />
        <div className="absolute -right-32 top-1/3 h-96 w-96 rounded-full bg-blue-600/10 blur-[130px]" />
        <div className="absolute -bottom-40 left-1/3 h-96 w-96 rounded-full bg-emerald-500/[0.06] blur-[150px]" />
      </div>

      {/* Institutional top bar */}
      <header className="relative z-20 mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-surface-container shadow-lg shadow-cyan-950/30">
            <span className="material-symbols-outlined text-[20px] text-primary">account_balance</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-on-surface">BMCE NOVA</span>
              <span className="rounded-full border border-primary/20 bg-primary/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-primary">
                KTU Portal
              </span>
            </div>
            <p className="hidden font-mono text-[10px] uppercase tracking-wider text-outline sm:block">
              Baselios Mathews II College of Engineering · Sasthamcotta
            </p>
          </div>
        </div>

        <button
          onClick={openDbInspector}
          className="flex items-center gap-1.5 rounded-full border border-tertiary/25 bg-tertiary/10 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-tertiary transition hover:bg-tertiary/15"
          title="Inspect the live Cloud Firestore connection"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-tertiary animate-pulse" />
          <span className="material-symbols-outlined text-[14px]">database</span>
          <span className="hidden sm:inline">Cloud DB Live</span>
        </button>
      </header>

      {/* Sliding auth card */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-2">
        <div className="relative flex min-h-[640px] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-surface-container-low/90 shadow-2xl shadow-cyan-950/40 backdrop-blur-xl md:flex-row">
          {/* BASE LEFT — registration form */}
          <section
            aria-label="Student Registration Form"
            className={`${
              isRegisterMode ? 'flex' : 'hidden md:flex'
            } custom-scroll max-h-none w-full flex-col justify-between p-6 sm:p-8 lg:p-10 md:w-1/2`}
          >
            <div>
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-tertiary/20 bg-tertiary/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-tertiary">
                    Scholar Enrollment
                  </span>
                  <span className="font-mono text-[11px] text-outline">KTU Form 1-A</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsRegisterMode(false)}
                  className="flex items-center gap-1 font-mono text-xs text-primary md:hidden"
                >
                  <span className="material-symbols-outlined text-sm">arrow_back</span> Sign In
                </button>
              </div>

              <h2 className="mb-1 text-2xl font-bold tracking-tight text-on-surface">Create Account</h2>
              <p className="mb-4 text-xs text-on-surface-variant">
                Provide authentic enrollment data for academic supervisor verification.
              </p>

              <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-primary/20 bg-primary/[0.05] p-3">
                <span className="material-symbols-outlined mt-0.5 shrink-0 text-lg text-primary">
                  verified_user
                </span>
                <p className="text-xs leading-relaxed text-on-surface">
                  <strong className="font-medium text-primary">Important:</strong> New student
                  registrations are immediately queued under{' '}
                  <span className="font-mono font-semibold uppercase text-tertiary">PENDING</span>{' '}
                  status and require Department HOD and Academic Admin clearance.
                </p>
              </div>

              {regSuccessMsg && (
                <div className="mb-3 flex items-start gap-2 rounded-lg border border-tertiary/30 bg-tertiary/10 p-3 text-xs text-tertiary">
                  <span className="material-symbols-outlined mt-0.5 shrink-0 text-base">task_alt</span>
                  <span>{regSuccessMsg}</span>
                </div>
              )}
              {regErrorMsg && (
                <div className="mb-3 flex items-start gap-2 rounded-lg border border-error/30 bg-error/10 p-3 text-xs text-error">
                  <span className="material-symbols-outlined mt-0.5 shrink-0 text-base">error</span>
                  <span>{regErrorMsg}</span>
                </div>
              )}

              <form onSubmit={handleRegisterSubmit} className="space-y-3">
                <div>
                  <label className={LABEL_CLS} htmlFor="regFullName">
                    Student Full Name <span className="text-primary">*</span>
                  </label>
                  <input
                    id="regFullName"
                    type="text"
                    required
                    placeholder="e.g. Anandha Krishnan M"
                    value={regName}
                    onChange={e => setRegName(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLS} htmlFor="regRollNo">
                      KTU Roll No <span className="text-primary">*</span>
                    </label>
                    <input
                      id="regRollNo"
                      type="text"
                      required
                      placeholder="BMC24CS083"
                      value={regStudentId}
                      onChange={e => setRegStudentId(e.target.value)}
                      className={`${INPUT_CLS} font-mono uppercase text-primary`}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS} htmlFor="regEmail">
                      Institutional Email <span className="text-primary">*</span>
                    </label>
                    <input
                      id="regEmail"
                      type="email"
                      required
                      placeholder="scholar@bmce.ac.in"
                      value={regEmail}
                      onChange={e => setRegEmail(e.target.value)}
                      className={INPUT_CLS}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLS} htmlFor="regDept">
                      Department <span className="text-primary">*</span>
                    </label>
                    <select
                      id="regDept"
                      value={regDept}
                      onChange={e => setRegDept(e.target.value)}
                      className="w-full cursor-pointer rounded-lg border border-white/10 bg-surface-dim px-2.5 py-2 text-xs text-on-surface transition-all focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    >
                      <option value="Computer Science and Engineering">CSE · Computer Science</option>
                      <option value="Artificial Intelligence and Data Science">AIDS · AI &amp; Data Science</option>
                      <option value="Electronics and Communication Engineering">ECE · Electronics &amp; Comm</option>
                      <option value="Electrical and Electronics Engineering">EEE · Electrical &amp; Electronics</option>
                      <option value="Mechanical Engineering">ME · Mechanical</option>
                      <option value="Civil Engineering">CE · Civil</option>
                    </select>
                  </div>
                  <div>
                    <label className={LABEL_CLS} htmlFor="regSem">
                      Semester <span className="text-primary">*</span>
                    </label>
                    <select
                      id="regSem"
                      value={regSemester}
                      onChange={e => setRegSemester(e.target.value)}
                      className="w-full cursor-pointer rounded-lg border border-white/10 bg-surface-dim px-2.5 py-2 text-xs text-on-surface transition-all focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map(sem => (
                        <option key={sem} value={sem}>
                          Semester {sem} (S{sem})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLS} htmlFor="regPass">
                      Create Passphrase <span className="text-primary">*</span>
                    </label>
                    <input
                      id="regPass"
                      type="password"
                      required
                      minLength={8}
                      placeholder="Min. 8 chars"
                      value={regPassword}
                      onChange={e => setRegPassword(e.target.value)}
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS} htmlFor="regPassConfirm">
                      Confirm Passphrase <span className="text-primary">*</span>
                    </label>
                    <input
                      id="regPassConfirm"
                      type="password"
                      required
                      minLength={8}
                      placeholder="Repeat passphrase"
                      value={regConfirmPassword}
                      onChange={e => setRegConfirmPassword(e.target.value)}
                      className={INPUT_CLS}
                    />
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLS} htmlFor="regPhone">
                    Phone Number
                  </label>
                  <input
                    id="regPhone"
                    type="tel"
                    placeholder="+91 9847000000"
                    value={regPhone}
                    onChange={e => setRegPhone(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>

                <div className="pt-1">
                  <label className="flex cursor-pointer select-none items-start gap-2">
                    <input
                      type="checkbox"
                      required
                      checked={honorAccepted}
                      onChange={e => setHonorAccepted(e.target.checked)}
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 cursor-pointer rounded border-white/20 bg-surface-dim accent-primary"
                    />
                    <span className="text-[11px] leading-tight text-on-surface-variant">
                      I accept the BMCE Academic Honor Code and verify details reflect KTU
                      registration records.
                    </span>
                  </label>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="group flex w-full items-center justify-center gap-2 rounded-lg bg-tertiary px-4 py-2.5 text-sm font-bold tracking-wide text-surface-dim shadow-lg shadow-tertiary/20 transition-all hover:bg-tertiary/90 disabled:opacity-50"
                  >
                    <span>{isLoading ? 'Submitting…' : 'Submit for Approval'}</span>
                    <span className="material-symbols-outlined text-base transition-transform group-hover:translate-x-1">
                      send
                    </span>
                  </button>
                </div>
              </form>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-3 font-mono text-[11px] text-outline">
              <span>PORTAL SECURE NODE</span>
              <button
                type="button"
                onClick={() => setIsRegisterMode(false)}
                className="text-primary hover:underline"
              >
                Switch to Sign In
              </button>
            </div>
          </section>

          {/* BASE RIGHT — sign in form */}
          <section
            aria-label="Sign In Form"
            className={`${
              isRegisterMode ? 'hidden md:flex' : 'flex'
            } w-full flex-col justify-between border-t border-white/5 bg-surface-container-low/95 p-6 sm:p-8 lg:p-10 md:w-1/2 md:border-l md:border-t-0`}
          >
            <div>
              <div className="mb-6 flex items-center justify-between">
                <div className="inline-flex rounded-xl border border-white/10 bg-surface-dim p-1">
                  <button
                    type="button"
                    onClick={() => handleRoleTab('STUDENT')}
                    className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-mono text-xs uppercase tracking-wider transition-all duration-200 ${
                      roleTab === 'STUDENT'
                        ? 'bg-primary-container font-semibold text-on-primary-container shadow-sm'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    <span className="material-symbols-outlined text-sm">school</span>
                    Student
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRoleTab('ADMIN')}
                    className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-mono text-xs uppercase tracking-wider transition-all duration-200 ${
                      roleTab === 'ADMIN'
                        ? 'bg-purple-500/25 font-semibold text-purple-200 shadow-sm'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    <span className="material-symbols-outlined text-sm">admin_panel_settings</span>
                    Admin
                  </button>
                </div>
                <span
                  className={`hidden shrink-0 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest sm:inline ${
                    roleTab === 'ADMIN'
                      ? 'border-purple-500/25 bg-purple-500/10 text-purple-300'
                      : 'border-primary/20 bg-primary/10 text-primary'
                  }`}
                >
                  {roleTab === 'ADMIN' ? 'Admin Control' : 'Student Cockpit'}
                </span>
              </div>

              <div className="mb-5">
                <h2 className="text-2xl font-bold tracking-tight text-on-surface">
                  {roleTab === 'ADMIN' ? 'Administrator Sign In' : 'Sign In to Cockpit'}
                </h2>
                <p className="mt-1 text-xs text-on-surface-variant">
                  {roleTab === 'ADMIN'
                    ? 'Authorization restricted to BMCE academic administrators.'
                    : 'Enter institutional credentials authenticated under the APJ AKTU network.'}
                </p>
              </div>

              {loginError && (
                <div className="mb-4 flex items-start gap-2 rounded-lg border border-error/30 bg-error/10 p-3 text-xs text-error">
                  <span className="material-symbols-outlined mt-0.5 shrink-0 text-base">error</span>
                  <span>{loginError}</span>
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className={LABEL_CLS} htmlFor="identifierInput">
                    {roleTab === 'ADMIN' ? 'Administrator Email' : 'Roll Number or Institutional Email'}{' '}
                    <span className="text-primary">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined pointer-events-none absolute left-3 text-lg text-outline">
                      badge
                    </span>
                    <input
                      id="identifierInput"
                      type="text"
                      required
                      value={identifier}
                      onChange={e => setIdentifier(e.target.value)}
                      placeholder={
                        roleTab === 'ADMIN' ? 'admin@bmce.ac.in' : 'e.g. BMC24CS083 or scholar@bmce.ac.in'
                      }
                      className={`${INPUT_CLS} pl-10 font-mono`}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className={`${LABEL_CLS} mb-0`} htmlFor="passwordInput">
                      Institutional Passphrase <span className="text-primary">*</span>
                    </label>
                    <span className="font-mono text-[11px] text-primary/80">Forgot key?</span>
                  </div>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined pointer-events-none absolute left-3 text-lg text-outline">
                      lock
                    </span>
                    <input
                      id="passwordInput"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="••••••••••••••••"
                      className={`${INPUT_CLS} pl-10 pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(prev => !prev)}
                      className="absolute right-3 text-outline transition-colors hover:text-on-surface"
                      aria-label={showPassword ? 'Hide passphrase' : 'Show passphrase'}
                    >
                      <span className="material-symbols-outlined text-lg">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <label className="flex cursor-pointer select-none items-center gap-2">
                    <input
                      type="checkbox"
                      defaultChecked
                      className="h-3.5 w-3.5 cursor-pointer rounded border-white/20 bg-surface-dim accent-primary"
                    />
                    <span className="text-xs text-on-surface-variant">Remember session</span>
                  </label>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-tertiary">
                    <span className="h-1.5 w-1.5 rounded-full bg-tertiary animate-pulse" />
                    KTU Node Online
                  </span>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className={`group flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-bold tracking-wide shadow-lg transition-all disabled:opacity-50 ${
                      roleTab === 'ADMIN'
                        ? 'bg-purple-500 text-white shadow-purple-500/20 hover:bg-purple-400'
                        : 'bg-primary text-on-primary shadow-cyan-500/20 hover:bg-cyan-300'
                    }`}
                  >
                    <span>{isLoading ? 'Verifying…' : 'Authorize & Connect'}</span>
                    <span className="material-symbols-outlined text-base transition-transform group-hover:translate-x-1">
                      arrow_forward
                    </span>
                  </button>
                </div>
              </form>

              <div className="relative mb-5 mt-6 flex items-center justify-center">
                <div className="h-px w-full bg-white/10" />
                <span className="absolute bg-surface-container-low px-2.5 font-mono text-[10px] uppercase tracking-wider text-outline">
                  or verify via SSO
                </span>
              </div>

              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={isLoading}
                className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-white/10 bg-surface-dim px-3 py-2.5 text-xs font-medium text-on-surface shadow-sm transition-all hover:bg-surface-container disabled:opacity-50"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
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
                <span>Continue with Google Workspace</span>
              </button>
            </div>

            <div className="mt-4 border-t border-white/5 pt-3 text-center md:hidden">
              <p className="text-xs text-on-surface-variant">
                New scholar to NOVA?{' '}
                <button
                  type="button"
                  onClick={() => setIsRegisterMode(true)}
                  className="ml-1 font-semibold text-primary underline"
                >
                  Register Now
                </button>
              </p>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-white/5 pt-3 font-mono text-[10px] text-outline sm:text-[11px]">
              <span>PORTAL VER: 4.9.2-OBSIDIAN</span>
              <span className="uppercase tracking-wider">Verification guide</span>
            </div>
          </section>

          {/* SLIDING OVERLAY PANEL (desktop) */}
          <div
            className={`absolute inset-y-0 left-0 z-20 hidden w-1/2 overflow-hidden border-r border-white/10 bg-gradient-to-br from-[#0c1629] via-[#091122] to-[#070b14] shadow-2xl transition-transform duration-700 ease-in-out md:flex ${
              isRegisterMode ? 'translate-x-full' : 'translate-x-0'
            }`}
          >
            <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-cyan-500/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-blue-600/15 blur-3xl" />
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white/[0.04] to-transparent" />

            {/* State 1 — welcome (sign-in mode) */}
            <div
              className={`absolute inset-0 z-10 flex flex-col justify-between p-8 transition-opacity duration-500 lg:p-10 ${
                isRegisterMode ? 'pointer-events-none opacity-0' : 'opacity-100'
              }`}
            >
              <div>
                <div className="mb-6 flex items-center gap-3.5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/15 bg-surface-container-high p-2 text-primary shadow-inner">
                    <span className="material-symbols-outlined text-2xl">account_balance</span>
                  </div>
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-widest text-primary">
                      Estd. 2002 · Kollam
                    </span>
                    <h3 className="text-base font-bold leading-tight text-on-surface">
                      Baselios Mathews II
                    </h3>
                    <p className="text-xs text-outline">College of Engineering (KTU Affiliated)</p>
                  </div>
                </div>

                <div className="mb-6">
                  <span className="mb-2 inline-block rounded-full border border-tertiary/20 bg-tertiary/10 px-2 py-0.5 font-mono text-xs uppercase tracking-wider text-tertiary">
                    Academic Portal
                  </span>
                  <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white">
                    Welcome, Scholar.
                  </h1>
                  <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
                    Access your real-time KTU grade curves, course registration tokens, laboratory
                    logs, and continuous internal assessments.
                  </p>
                </div>
              </div>

              <div className="border-t border-white/10 pt-4">
                <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-white/10 bg-surface-container/70 p-4 sm:flex-row">
                  <div>
                    <span className="block text-xs font-semibold text-white">New to BMCE NOVA?</span>
                    <span className="text-[11px] text-outline">
                      Self-register using your assigned Roll Number.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsRegisterMode(true)}
                    className="flex w-full shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-on-primary shadow-md shadow-cyan-500/20 transition-all hover:bg-cyan-300 sm:w-auto"
                  >
                    <span>Register Now</span>
                    <span className="material-symbols-outlined text-sm">arrow_forward</span>
                  </button>
                </div>
              </div>
            </div>

            {/* State 2 — already enrolled (register mode) */}
            <div
              className={`absolute inset-0 z-10 flex flex-col justify-between p-8 transition-opacity duration-500 lg:p-10 ${
                isRegisterMode ? 'opacity-100' : 'pointer-events-none opacity-0'
              }`}
            >
              <div>
                <div className="mb-6 flex items-center gap-3.5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/15 bg-surface-container-high p-2 text-primary shadow-inner">
                    <span className="material-symbols-outlined text-2xl">verified_user</span>
                  </div>
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-widest text-secondary">
                      KTU Verification Desk
                    </span>
                    <h3 className="text-base font-bold leading-tight text-on-surface">
                      Identity Gatekeeper
                    </h3>
                    <p className="text-xs text-outline">Academic Clearance &amp; Security</p>
                  </div>
                </div>

                <div className="mb-6">
                  <span className="mb-2 inline-block rounded-full border border-primary/20 bg-primary/10 px-2 py-0.5 font-mono text-xs uppercase tracking-wider text-primary">
                    Authorized Access Only
                  </span>
                  <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white">
                    Already Enrolled?
                  </h1>
                  <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
                    If your candidate profile is approved or you already hold institutional login
                    credentials, enter your cockpit workspace directly.
                  </p>
                </div>

                <div className="my-6 space-y-3">
                  <div className="space-y-1.5 rounded-xl border border-white/5 bg-surface-container/40 p-3 text-xs text-on-surface-variant">
                    <div className="flex items-center gap-2 font-semibold text-on-surface">
                      <span className="material-symbols-outlined text-base text-primary">gavel</span>
                      <span>Institutional Access Protocol</span>
                    </div>
                    <p className="text-[11px] leading-relaxed">
                      Scholars must use authorized{' '}
                      <span className="font-mono text-white">@bmce.ac.in</span> institutional email
                      handles or authenticated Roll Numbers. Duplicate accounts are automatically
                      flagged by IQAC.
                    </p>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-white/5 bg-surface-container/40 p-3 text-xs">
                    <span className="font-mono text-outline">STATUS AUDIT:</span>
                    <span className="flex items-center gap-1 font-mono font-medium text-tertiary">
                      <span className="h-1.5 w-1.5 rounded-full bg-tertiary" /> 24/7 ACTIVE
                    </span>
                  </div>
                </div>
              </div>

              <div className="border-t border-white/10 pt-4">
                <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-white/10 bg-surface-container/70 p-4 sm:flex-row">
                  <div>
                    <span className="block text-xs font-semibold text-white">Already registered?</span>
                    <span className="text-[11px] text-outline">Authorize and access your dashboard.</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsRegisterMode(false)}
                    className="flex w-full shrink-0 items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-surface-container-highest px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-primary shadow-md transition-all hover:bg-surface-bright hover:text-white sm:w-auto"
                  >
                    <span className="material-symbols-outlined text-sm">arrow_back</span>
                    <span>Click to Sign In</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 mx-auto w-full max-w-5xl px-6 py-3 text-center font-mono text-[11px] text-outline">
        Baselios Mathews II College of Engineering · APJ Abdul Kalam Technological University
        Affiliated Node
      </footer>

      {/* Live database inspector */}
      {showDbModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-dim/80 p-4 backdrop-blur-md">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-white/10 bg-surface-container-low text-on-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.07] bg-surface px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[18px] text-primary">database</span>
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-on-surface">
                  Cloud Firestore Inspector
                </span>
              </div>
              <button
                onClick={() => setShowDbModal(false)}
                className="rounded-lg p-1 text-outline transition-colors hover:bg-white/[0.06] hover:text-on-surface"
                aria-label="Close"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="space-y-4 p-6">
              <div className="space-y-2 rounded-xl border border-white/[0.07] bg-surface p-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-outline">Database status:</span>
                  <span className="flex items-center gap-1.5 font-mono font-bold text-tertiary">
                    <span className="h-1.5 w-1.5 rounded-full bg-tertiary animate-pulse" />
                    ONLINE
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-outline">Database ID:</span>
                  <span className="max-w-[240px] truncate font-mono text-[11px] text-primary">
                    ai-studio-studentsportalbm
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-outline">GCP project:</span>
                  <span className="font-mono text-[11px] text-on-surface">agile-depot-wlczw</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-outline">Driver / SDK:</span>
                  <span className="font-mono text-[11px] text-on-surface-variant">
                    Firebase JS SDK v13.x
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={dbTesting}
                onClick={runLiveDatabaseTest}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-container px-4 py-3 text-xs font-bold uppercase tracking-wider text-on-primary-container shadow-lg transition hover:bg-primary disabled:opacity-50"
              >
                <span className={`material-symbols-outlined text-[18px] ${dbTesting ? 'animate-spin' : ''}`}>
                  sync
                </span>
                <span>{dbTesting ? 'Executing live ping…' : 'Run real-time write & read test'}</span>
              </button>

              {dbResult && (
                <div
                  className={`space-y-1.5 rounded-xl border p-4 text-xs ${
                    dbResult.status === 'ONLINE'
                      ? 'border-tertiary/30 bg-tertiary/10 text-tertiary'
                      : 'border-error/30 bg-error/10 text-error'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold">
                    <span className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-base">task_alt</span>
                      <span>Result: {dbResult.status}</span>
                    </span>
                    <span className="font-mono text-[11px]">Latency: {dbResult.latencyMs}ms</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-on-surface-variant">
                    {dbResult.message}
                  </p>
                  <div className="pt-1 font-mono text-[10px] text-outline">
                    Verified at {dbResult.timestamp}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
