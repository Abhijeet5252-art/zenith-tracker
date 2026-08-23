import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Compass, 
  Sparkles, 
  Lock, 
  Mail, 
  User, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  ShieldCheck, 
  ArrowRight, 
  PlusCircle, 
  Radio, 
  KeyRound,
  ChevronRight,
  Database
} from 'lucide-react';
import { 
  UserProfile, 
} from '../types';
import { 
  ACCOUNT_TYPES, 
  AccountTypeOption, 
  authenticateUser, 
  registerNewUser,
  resetUserPassword 
} from '../services/authService';
import { getLiveTimeInTimezone } from '../services/liveTimeService';
import { playHapticClick } from '../services/soundService';
import { signInWithGoogle } from '../firebase/auth';
import { syncUserProfileToFirestore, fetchUserProfileFromFirestore } from '../firebase/firestore';

interface LoginPageProps {
  onLoginSuccess: (user: UserProfile) => void;
  timezoneId?: string;
}

export const LoginPage: React.FC<LoginPageProps> = ({ 
  onLoginSuccess,
  timezoneId = 'local'
}) => {
  const [activeTab, setActiveTab] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [liveTime, setLiveTime] = useState(() => getLiveTimeInTimezone(timezoneId));

  // Sign In Form State
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Sign Up Form State
  const [signupName, setSignupName] = useState('');
  const [signupEmailOrId, setSignupEmailOrId] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [selectedAccountType, setSelectedAccountType] = useState<AccountTypeOption['type']>('engineer');

  // Reset Password State
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);

  // Feedback State
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Live second ticker
  useEffect(() => {
    const timer = setInterval(() => {
      setLiveTime(getLiveTimeInTimezone(timezoneId));
    }, 1000);
    return () => clearInterval(timer);
  }, [timezoneId]);

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setIsLoading(true);
    playHapticClick('thock');

    try {
      const { user } = await signInWithGoogle();
      // Check if user already exists in Firestore
      const existing = await fetchUserProfileFromFirestore(user.id);
      const mergedUser = existing ? { ...user, ...existing } : user;
      
      // Save profile to Firestore
      await syncUserProfileToFirestore(mergedUser);

      setSuccessMsg(`Authenticated via Google Firebase! Welcome, ${mergedUser.name}!`);
      setTimeout(() => {
        onLoginSuccess(mergedUser);
      }, 500);
    } catch (err: any) {
      console.error('Google Sign-In failure:', err);
      setErrorMsg(err.message || 'Google Authentication was cancelled or failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsLoading(true);

    setTimeout(() => {
      const result = authenticateUser(loginIdentifier, loginPassword);
      setIsLoading(false);
      if (result.success && result.user) {
        playHapticClick('thock');
        setSuccessMsg(`Welcome back, ${result.user.name}! Loading isolated workspace...`);
        setTimeout(() => {
          onLoginSuccess(result.user!);
        }, 500);
      } else {
        playHapticClick('subtle');
        setErrorMsg(result.error || 'Authentication failed. Please check your credentials or click "Reset Password".');
      }
    }, 300);
  };

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsLoading(true);

    setTimeout(() => {
      const result = registerNewUser({
        name: signupName,
        emailOrId: signupEmailOrId,
        password: signupPassword,
        accountType: selectedAccountType,
      });
      setIsLoading(false);
      if (result.success && result.user) {
        playHapticClick('thock');
        setSuccessMsg(`Account created! Launching fresh, clean-slate workspace for ${result.user.name}...`);
        setTimeout(() => {
          onLoginSuccess(result.user!);
        }, 500);
      } else {
        playHapticClick('subtle');
        setErrorMsg(result.error || 'Account creation failed.');
      }
    }, 300);
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (resetNewPassword !== resetConfirmPassword) {
      setErrorMsg('New passwords do not match. Please re-enter.');
      return;
    }

    if (resetNewPassword.length < 4) {
      setErrorMsg('New password must be at least 4 characters long.');
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      const result = resetUserPassword(resetIdentifier, resetNewPassword);
      setIsLoading(false);

      if (result.success && result.user) {
        playHapticClick('thock');
        setSuccessMsg(result.message);
        setLoginIdentifier(resetIdentifier);
        setLoginPassword(resetNewPassword);
        // Switch back to sign-in or auto sign-in after brief pause
        setTimeout(() => {
          setActiveTab('signin');
        }, 1200);
      } else {
        playHapticClick('subtle');
        setErrorMsg(result.message || 'Unable to reset password. Please check your user ID or email.');
      }
    }, 350);
  };

  return (
    <div className="min-h-screen w-full bg-[#060a14] text-slate-100 flex flex-col justify-between relative overflow-hidden font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Background Animated Gradient Mesh */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-cyan-600/10 blur-[130px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-indigo-600/10 blur-[140px]" />
        <div className="absolute top-[35%] right-[20%] w-[35vw] h-[35vw] rounded-full bg-emerald-600/5 blur-[120px]" />
        <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:28px_28px] opacity-25" />
      </div>

      {/* Top Navbar */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-8 py-5 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-cyan-400 via-indigo-500 to-sky-500 flex items-center justify-center text-white shadow-lg shadow-cyan-500/30">
            <Compass className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-base tracking-tight text-white font-mono">
                ZENITH
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-400/30 uppercase tracking-wider">
                Protocol v2.4
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Discipline Routine, Habits Matrix & Focus Engine
            </p>
          </div>
        </div>

        {/* Live Network Clock Badge */}
        <div className="hidden sm:flex items-center gap-3 bg-slate-900/80 backdrop-blur-md border border-slate-800 rounded-2xl px-3.5 py-1.5 shadow-lg">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <div className="flex flex-col">
            <span className="font-mono text-xs font-bold text-white tracking-tight">
              {liveTime.time12Str}
            </span>
            <span className="text-[9px] text-slate-400 font-medium">
              {liveTime.timezoneLabel}
            </span>
          </div>
          <div className="pl-2 border-l border-slate-800 text-[10px] text-emerald-400 font-mono flex items-center gap-1">
            <Radio className="w-3 h-3 animate-pulse" />
            <span>NTP Live</span>
          </div>
        </div>
      </header>

      {/* Main Authentication Container */}
      <main className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 flex-1 flex flex-col items-center justify-center">
        <div className="w-full max-w-2xl bg-[#0b1329]/90 backdrop-blur-2xl border border-slate-800/90 rounded-3xl p-6 sm:p-9 shadow-2xl shadow-cyan-950/40">
          
          {/* Header Description */}
          <div className="text-center space-y-1.5 mb-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Dedicated User Isolation & High Security</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {activeTab === 'signin' && 'Sign In to Your Workspace'}
              {activeTab === 'signup' && 'Create Your Personal Account'}
              {activeTab === 'reset' && 'Reset Account Password'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
              {activeTab === 'signin' && 'Enter your unique ID, email, or username to restore your personalized routine and habits.'}
              {activeTab === 'signup' && 'A pristine, blank workspace will be generated so you can define your custom habits from scratch.'}
              {activeTab === 'reset' && 'Forgot or need to change your password? Enter your user ID or email to set a new password.'}
            </p>
          </div>

          {/* Google Sign-In with Firebase Auth Button */}
          <div className="mb-6 space-y-3">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-2xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs shadow-lg transition-all flex items-center justify-center gap-3 border border-slate-200 cursor-pointer disabled:opacity-50"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.97 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                />
              </svg>
              <span>Continue with Google (Firebase Auth)</span>
            </button>

            <div className="flex items-center gap-3">
              <div className="h-px bg-slate-800 flex-1" />
              <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 font-mono">
                or use isolated credentials
              </span>
              <div className="h-px bg-slate-800 flex-1" />
            </div>
          </div>

          {/* Tab Navigation Pill */}
          <div className="flex p-1 mb-6 bg-slate-900/90 rounded-2xl border border-slate-800 shadow-inner">
            <button
              type="button"
              onClick={() => {
                playHapticClick('crisp');
                setActiveTab('signin');
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 ${
                activeTab === 'signin'
                  ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-md shadow-cyan-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playHapticClick('crisp');
                setActiveTab('signup');
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 ${
                activeTab === 'signup'
                  ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-md shadow-cyan-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Create Account</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playHapticClick('crisp');
                setActiveTab('reset');
                setErrorMsg(null);
                setSuccessMsg(null);
                if (loginIdentifier && !resetIdentifier) {
                  setResetIdentifier(loginIdentifier);
                }
              }}
              className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 ${
                activeTab === 'reset'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Reset Password</span>
            </button>
          </div>

          {/* Feedback Messages */}
          <AnimatePresence>
            {errorMsg && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="mb-5 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 font-medium flex items-center gap-2.5"
              >
                <div className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                <span>{errorMsg}</span>
              </motion.div>
            )}

            {successMsg && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="mb-5 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 font-medium flex items-center gap-2.5"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{successMsg}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ------------------------------------------------------------- */}
          {/* TAB 1: SIGN IN FORM */}
          {/* ------------------------------------------------------------- */}
          {activeTab === 'signin' && (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Unique User ID / Email Address / Username
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="e.g. akashst1001@gmail.com or username"
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-900/80 border border-slate-800 rounded-2xl text-xs text-white placeholder:text-slate-500 focus:outline-hidden focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 font-mono transition-all"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-300">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      playHapticClick('subtle');
                      setResetIdentifier(loginIdentifier);
                      setActiveTab('reset');
                    }}
                    className="text-[11px] text-cyan-400 hover:text-cyan-300 hover:underline font-medium"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    placeholder="Enter your password..."
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-900/80 border border-slate-800 rounded-2xl text-xs text-white placeholder:text-slate-500 focus:outline-hidden focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 font-mono transition-all"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-4 rounded-2xl font-bold text-xs bg-gradient-to-r from-cyan-500 via-indigo-600 to-sky-500 hover:from-cyan-400 hover:to-indigo-500 text-white shadow-lg shadow-cyan-500/25 transition-all flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Unlock Isolated Workspace</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="pt-2 text-center">
                <p className="text-[11px] text-slate-500">
                  New to Zenith Protocol?{' '}
                  <button
                    type="button"
                    onClick={() => setActiveTab('signup')}
                    className="text-cyan-400 hover:underline font-semibold"
                  >
                    Create a free account
                  </button>
                </p>
              </div>
            </form>
          )}

          {/* ------------------------------------------------------------- */}
          {/* TAB 2: CREATE FRESH ACCOUNT */}
          {/* ------------------------------------------------------------- */}
          {activeTab === 'signup' && (
            <form onSubmit={handleSignUp} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="e.g. Maya Lin"
                      value={signupName}
                      onChange={(e) => setSignupName(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-900/80 border border-slate-800 rounded-2xl text-xs text-white placeholder:text-slate-500 focus:outline-hidden focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Unique User ID or Email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="e.g. maya@discipline.io or maya_dev"
                      value={signupEmailOrId}
                      onChange={(e) => setSignupEmailOrId(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-900/80 border border-slate-800 rounded-2xl text-xs text-white placeholder:text-slate-500 focus:outline-hidden focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 font-mono transition-all"
                      required
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Password (min 4 characters)
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type={showSignupPassword ? 'text' : 'password'}
                    placeholder="Create a secure password..."
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-900/80 border border-slate-800 rounded-2xl text-xs text-white placeholder:text-slate-500 focus:outline-hidden focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 font-mono transition-all"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignupPassword(!showSignupPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    {showSignupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Account Focus Domain Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Select Your Account Focus Domain:
                </label>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {ACCOUNT_TYPES.map((type) => {
                    const isSelected = selectedAccountType === type.type;
                    return (
                      <button
                        key={type.type}
                        type="button"
                        onClick={() => {
                          playHapticClick('thock');
                          setSelectedAccountType(type.type);
                        }}
                        className={`p-3 rounded-2xl text-left border transition-all relative overflow-hidden ${
                          isSelected
                            ? 'bg-gradient-to-br from-cyan-500/20 via-indigo-500/20 to-slate-900 border-cyan-400 shadow-md shadow-cyan-500/20 ring-1 ring-cyan-400'
                            : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-base">{type.icon}</span>
                          <span className="text-xs font-bold text-white truncate">
                            {type.title}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 line-clamp-2">
                          {type.description}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Clean Slate Habits Notice */}
                <div className="mt-3 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-2.5">
                  <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="text-xs text-emerald-300">
                    <p className="font-semibold text-emerald-200">✨ Clean Slate Workspace</p>
                    <p className="text-[11px] text-emerald-400/90 mt-0.5">
                      Your account will start with zero pre-populated habits. You will have complete freedom to define and configure your habits from scratch!
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-4 rounded-2xl font-bold text-xs bg-gradient-to-r from-emerald-500 via-teal-600 to-cyan-500 hover:from-emerald-400 hover:to-teal-500 text-white shadow-lg shadow-emerald-500/25 transition-all flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Initialize Fresh Workspace</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* ------------------------------------------------------------- */}
          {/* TAB 3: RESET PASSWORD */}
          {/* ------------------------------------------------------------- */}
          {activeTab === 'reset' && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Your Registered User ID, Email, or Username
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="e.g. akashst1001@gmail.com or username"
                    value={resetIdentifier}
                    onChange={(e) => setResetIdentifier(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-900/80 border border-slate-800 rounded-2xl text-xs text-white placeholder:text-slate-500 focus:outline-hidden focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 font-mono transition-all"
                    required
                  />
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  Enter the email address or unique ID you used when creating your account.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type={showResetPassword ? 'text' : 'password'}
                      placeholder="Min 4 characters..."
                      value={resetNewPassword}
                      onChange={(e) => setResetNewPassword(e.target.value)}
                      className="w-full pl-10 pr-10 py-2.5 bg-slate-900/80 border border-slate-800 rounded-2xl text-xs text-white placeholder:text-slate-500 focus:outline-hidden focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 font-mono transition-all"
                      required
                      minLength={4}
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetPassword(!showResetPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      {showResetPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type={showResetPassword ? 'text' : 'password'}
                      placeholder="Re-enter password..."
                      value={resetConfirmPassword}
                      onChange={(e) => setResetConfirmPassword(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-900/80 border border-slate-800 rounded-2xl text-xs text-white placeholder:text-slate-500 focus:outline-hidden focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 font-mono transition-all"
                      required
                      minLength={4}
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-4 rounded-2xl font-bold text-xs bg-gradient-to-r from-amber-500 via-orange-600 to-amber-600 hover:from-amber-400 hover:to-orange-500 text-white shadow-lg shadow-amber-500/25 transition-all flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <KeyRound className="w-4 h-4" />
                    <span>Reset & Update Password</span>
                  </>
                )}
              </button>

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('signin')}
                  className="text-xs text-slate-400 hover:text-white transition-colors"
                >
                  ← Back to Sign In
                </button>
              </div>
            </form>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-4 py-4 text-center text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-slate-900">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-cyan-400" />
          <span>Local Storage Partitioning • Isolated User States</span>
        </div>
        <span className="font-mono text-[11px] text-slate-400">
          Zenith Protocol • High Performance Discipline & Habit System
        </span>
      </footer>
    </div>
  );
};
