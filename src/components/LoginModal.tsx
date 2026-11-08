import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { X, CheckCircle2, AlertCircle, ArrowRight, Lock, School } from 'lucide-react';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose }) => {
  const { signInWithGoogle, signInWithEmail, registerWithEmail } = useAuth();

  const [activeTab, setActiveTab] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  
  // Login form state
  const [email, setEmail] = useState('sreyaskumar2006@gmail.com');
  const [password, setPassword] = useState('Bmce@2026!');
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

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    setLoginError(null);
    setIsLoading(true);
    try {
      await signInWithGoogle();
      onClose();
    } catch (err: any) {
      if (err.code === 'auth/popup-closed-by-user') {
        setLoginError('Google sign-in popup closed. Please try again.');
      } else {
        setLoginError(err.message || 'Google authentication failed.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsLoading(true);

    try {
      await signInWithEmail(email, password);
      onClose();
    } catch (err: any) {
      setLoginError(err.message || 'Invalid email or password.');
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
        email: regEmail,
        password: regPassword,
        name: regName,
        studentId: regStudentId,
        department: regDept,
        semester: parseInt(regSemester),
        phone: regPhone,
      });

      setRegSuccessMsg(
        'Student registration submitted successfully! Your account status is set to PENDING as required by BMCE College portal specifications. The administrator can verify and activate your record in the Admin Portal.'
      );
      setTimeout(() => {
        setActiveTab('LOGIN');
        setEmail(regEmail);
        setRegSuccessMsg(null);
      }, 3500);
    } catch (err: any) {
      setRegErrorMsg(err.message || 'Registration failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-lg bg-[#0c1324] border border-cyan-500/30 rounded-2xl shadow-2xl overflow-hidden text-slate-100 my-8">
        {/* Top Header Banner */}
        <div className="bg-gradient-to-r from-cyan-950 via-[#0e1832] to-indigo-950 p-6 text-center border-b border-cyan-800/30 relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800/60 transition"
          >
            <X className="w-5 h-5" />
          </button>
          
          <div className="w-12 h-12 mx-auto mb-2 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/30 font-black text-xl text-slate-950">
            BMCE
          </div>
          <h2 className="text-xl font-bold tracking-tight text-white">
            Baselios Mathews II College of Engineering
          </h2>
          <p className="text-xs text-cyan-300 font-medium mt-0.5">
            Role-Based Student & Content Management Portal (NOVA)
          </p>
        </div>

        {/* Tab Selector */}
        <div className="grid grid-cols-2 border-b border-slate-800 bg-[#0a0f1d]">
          <button
            onClick={() => {
              setActiveTab('LOGIN');
              setLoginError(null);
            }}
            className={`py-3 text-xs font-bold uppercase tracking-wider transition border-b-2 ${
              activeTab === 'LOGIN'
                ? 'border-cyan-400 text-cyan-400 bg-cyan-950/20'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Sign In with Email
          </button>
          <button
            onClick={() => {
              setActiveTab('REGISTER');
              setRegErrorMsg(null);
              setRegSuccessMsg(null);
            }}
            className={`py-3 text-xs font-bold uppercase tracking-wider transition border-b-2 ${
              activeTab === 'REGISTER'
                ? 'border-cyan-400 text-cyan-400 bg-cyan-950/20'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            New Student Registration
          </button>
        </div>

        <div className="p-6">
          {activeTab === 'LOGIN' ? (
            <div className="space-y-4">
              {/* Google Instant Authentication Button */}
              <div>
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={isLoading}
                  className="w-full py-3 px-4 bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs uppercase tracking-wider rounded-xl shadow-md flex items-center justify-center gap-3 transition disabled:opacity-50"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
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
                  <span>Continue with Real Google Account</span>
                </button>
                <p className="text-[10px] text-center text-slate-400 mt-1.5">
                  Instant real-time authentication using your Google institutional email.
                </p>
              </div>

              <div className="flex items-center gap-3 my-2">
                <div className="h-px bg-slate-800 flex-1" />
                <span className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Or Institutional Email</span>
                <div className="h-px bg-slate-800 flex-1" />
              </div>

              {loginError && (
                <div className="p-3 bg-rose-950/40 border border-rose-500/40 rounded-lg text-xs text-rose-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{loginError}</span>
                </div>
              )}

              <form onSubmit={handleEmailLogin} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Institutional Email / Student ID
                  </label>
                  <input
                    type="text"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    placeholder="e.g. sreyaskumar2006@gmail.com or BMC24CS083"
                    className="w-full bg-slate-900 border border-slate-700 focus:border-cyan-400 rounded-lg px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none transition font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Password</label>
                  <input
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                    className="w-full bg-slate-900 border border-slate-700 focus:border-cyan-400 rounded-lg px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none transition"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold uppercase tracking-wider text-xs rounded-xl shadow-lg shadow-cyan-500/25 transition disabled:opacity-50"
                >
                  {isLoading ? 'Verifying Account...' : 'Sign In with Email'}
                </button>
              </form>
            </div>
          ) : (
            <div>
              {regSuccessMsg && (
                <div className="mb-4 p-3 bg-emerald-950/50 border border-emerald-500/50 rounded-lg text-xs text-emerald-200 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{regSuccessMsg}</span>
                </div>
              )}

              {regErrorMsg && (
                <div className="mb-4 p-3 bg-rose-950/40 border border-rose-500/40 rounded-lg text-xs text-rose-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{regErrorMsg}</span>
                </div>
              )}

              <form onSubmit={handleRegisterSubmit} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Sreyas Kumar A"
                      value={regName}
                      onChange={e => setRegName(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Student Roll / ID *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. BMC24CS083"
                      value={regStudentId}
                      onChange={e => setRegStudentId(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. sreyas@bmce.ac.in"
                      value={regEmail}
                      onChange={e => setRegEmail(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Password *
                    </label>
                    <input
                      type="password"
                      required
                      placeholder="Create secure password"
                      value={regPassword}
                      onChange={e => setRegPassword(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Department
                    </label>
                    <select
                      value={regDept}
                      onChange={e => setRegDept(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                    >
                      <option value="Computer Science and Engineering">Computer Science & Engineering</option>
                      <option value="Electronics and Communication Engineering">Electronics & Communication</option>
                      <option value="Mechanical Engineering">Mechanical Engineering</option>
                      <option value="Civil Engineering">Civil Engineering</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Semester
                    </label>
                    <select
                      value={regSemester}
                      onChange={e => setRegSemester(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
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

                <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-800 text-[11px] text-slate-400">
                  <span className="font-semibold text-cyan-300">Approval Workflow:</span> In accordance with APJ Abdul Kalam Technological University & BMCE Security Architecture, all new student submissions default to <span className="font-mono text-amber-300 font-semibold">PENDING</span> status until approved by the Academic Administrator.
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full mt-2 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-bold uppercase tracking-wider text-xs rounded-xl shadow-lg shadow-emerald-500/20 transition disabled:opacity-50"
                >
                  {isLoading ? 'Submitting Registration...' : 'Complete Student Registration'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
