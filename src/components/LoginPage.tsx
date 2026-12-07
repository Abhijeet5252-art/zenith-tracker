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
    <div className="min-h-screen w-full bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col justify-between relative overflow-hidden font-sans selection:bg-[var(--accent-primary-soft)] selection:text-[var(--accent-primary)]">
      {/* Subtle Editorial Atmospheric Layer */}
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage: 'radial-gradient(var(--border-hairline) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[70vw] h-[40vh] rounded-full opacity-[0.06]"
          style={{ background: 'radial-gradient(circle, var(--accent-primary), transparent 70%)' }}
        />
      </div>

      {/* Top Navbar */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-8 py-5 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[var(--accent-primary)] flex items-center justify-center text-[var(--accent-primary-fg)] shadow-sm">
            <Compass className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-semibold text-lg tracking-tight text-[var(--text-primary)]">
                Zenith
              </span>
              <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-[var(--bg-inset)] text-[var(--text-secondary)] border border-[var(--border-hairline)] uppercase tracking-wider">
                v2.4
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              Discipline Routine, Habits Matrix & Focus Engine
            </p>
          </div>
        </div>

        {/* Live Network Clock Badge */}
        <div className="hidden sm:flex items-center gap-3 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl px-3.5 py-1.5 shadow-sm">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--accent-primary)] opacity-60"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--accent-primary)]"></span>
          </span>
          <div className="flex flex-col">
            <span className="font-mono tabular-nums text-xs font-semibold text-[var(--text-primary)] tracking-tight">
              {liveTime.time12Str}
            </span>
            <span className="text-[9px] text-[var(--text-muted)] font-medium">
              {liveTime.timezoneLabel}
            </span>
          </div>
          <div className="pl-2.5 border-l border-[var(--border-hairline)] text-[10px] text-[var(--accent-primary)] font-mono flex items-center gap-1">
            <Radio className="w-3 h-3" />
            <span>Live</span>
          </div>
        </div>
      </header>

      {/* Main Authentication Container */}
      <main className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 flex-1 flex flex-col items-center justify-center">
        <div className="w-full max-w-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-3xl p-6 sm:p-10 shadow-xl">
          
          {/* Header Description */}
          <div className="text-center space-y-2 mb-7">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/20 text-[var(--accent-primary)] text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Dedicated User Isolation</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] tracking-tight">
              {activeTab === 'signin' && 'Sign In to Your Workspace'}
              {activeTab === 'signup' && 'Create Your Personal Account'}
              {activeTab === 'reset' && 'Reset Account Password'}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
              {activeTab === 'signin' && 'Enter your unique ID, email, or username to restore your personalized routine and habits.'}
              {activeTab === 'signup' && 'A clean-slate workspace will be generated so you can define your custom habits from scratch.'}
              {activeTab === 'reset' && 'Need to update your password? Enter your user ID or email to set a new password.'}
            </p>
          </div>

          {/* Google Sign-In with Firebase Auth Button */}
          <div className="mb-6 space-y-3">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-2xl bg-[var(--bg-inset)] hover:bg-[var(--bg-canvas)] text-[var(--text-primary)] font-semibold text-xs transition-all flex items-center justify-center gap-3 border border-[var(--border-strong)] cursor-pointer disabled:opacity-50"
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
              <div className="h-px bg-[var(--border-hairline)] flex-1" />
              <span className="text-[10px] uppercase tracking-wider font-semibold text-[var(--text-muted)] font-mono">
                or use isolated credentials
              </span>
              <div className="h-px bg-[var(--border-hairline)] flex-1" />
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex p-1 mb-6 bg-[var(--bg-inset)] rounded-2xl border border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => {
                playHapticClick('crisp');
                setActiveTab('signin');
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`flex-1 py-2.5 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-2 ${
                activeTab === 'signin'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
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
              className={`flex-1 py-2.5 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-2 ${
                activeTab === 'signup'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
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
              className={`flex-1 py-2.5 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-2 ${
                activeTab === 'reset'
                  ? 'bg-[var(--accent-amber)] text-[var(--accent-primary-fg)] shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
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
                className="mb-5 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-500 dark:text-rose-300 font-medium flex items-center gap-2.5"
              >
                <div className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                <span>{errorMsg}</span>
              </motion.div>
            )}

            {successMsg && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="mb-5 p-3.5 rounded-2xl bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/25 text-xs text-[var(--accent-primary)] font-medium flex items-center gap-2.5"
              >
                <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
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
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Unique User ID / Email Address / Username
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    placeholder="e.g. akashst1001@gmail.com or username"
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-[var(--bg-inset)] border border-[var(--border-hairline)] rounded-2xl text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-hidden focus:border-[var(--accent-primary)] font-mono transition-colors"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[var(--text-secondary)]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      playHapticClick('subtle');
                      setResetIdentifier(loginIdentifier);
                      setActiveTab('reset');
                    }}
                    className="text-[11px] text-[var(--accent-primary)] hover:underline font-medium"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    placeholder="Enter your password..."
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 bg-[var(--bg-inset)] border border-[var(--border-hairline)] rounded-2xl text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-hidden focus:border-[var(--accent-primary)] font-mono transition-colors"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-4 rounded-2xl font-semibold text-xs bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-[var(--accent-primary-fg)]/30 border-t-[var(--accent-primary-fg)] rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Unlock Isolated Workspace</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="pt-2 text-center">
                <p className="text-[11px] text-[var(--text-muted)]">
                  New to Zenith?{' '}
                  <button
                    type="button"
                    onClick={() => setActiveTab('signup')}
                    className="text-[var(--accent-primary)] hover:underline font-semibold"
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
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                    <input
                      type="text"
                      placeholder="e.g. Maya Lin"
                      value={signupName}
                      onChange={(e) => setSignupName(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-[var(--bg-inset)] border border-[var(--border-hairline)] rounded-2xl text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-hidden focus:border-[var(--accent-primary)] transition-colors"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                    Unique User ID or Email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                    <input
                      type="text"
                      placeholder="e.g. maya@discipline.io or maya_dev"
                      value={signupEmailOrId}
                      onChange={(e) => setSignupEmailOrId(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-[var(--bg-inset)] border border-[var(--border-hairline)] rounded-2xl text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-hidden focus:border-[var(--accent-primary)] font-mono transition-colors"
                      required
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Password (min 4 characters)
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                  <input
                    type={showSignupPassword ? 'text' : 'password'}
                    placeholder="Create a secure password..."
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 bg-[var(--bg-inset)] border border-[var(--border-hairline)] rounded-2xl text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-hidden focus:border-[var(--accent-primary)] font-mono transition-colors"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignupPassword(!showSignupPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    {showSignupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Account Focus Domain Selection */}
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2">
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
                            ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/40'
                            : 'bg-[var(--bg-inset)] border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-base">{type.icon}</span>
                          <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                            {type.title}
                          </span>
                        </div>
                        <p className="text-[10px] text-[var(--text-muted)] line-clamp-2">
                          {type.description}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Clean Slate Habits Notice */}
                <div className="mt-3 p-3.5 rounded-2xl bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/20 flex items-start gap-2.5">
                  <Sparkles className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
                  <div className="text-xs text-[var(--text-secondary)]">
                    <p className="font-semibold text-[var(--text-primary)]">Clean Slate Workspace</p>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                      Your account starts with zero pre-populated habits so you can configure your practice from scratch.
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-4 rounded-2xl font-semibold text-xs bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-[var(--accent-primary-fg)]/30 border-t-[var(--accent-primary-fg)] rounded-full animate-spin" />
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
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Your Registered User ID, Email, or Username
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    placeholder="e.g. akashst1001@gmail.com or username"
                    value={resetIdentifier}
                    onChange={(e) => setResetIdentifier(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-[var(--bg-inset)] border border-[var(--border-hairline)] rounded-2xl text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-hidden focus:border-[var(--accent-amber)] font-mono transition-colors"
                    required
                  />
                </div>
                <p className="text-[10px] text-[var(--text-muted)] mt-1">
                  Enter the email address or unique ID you used when creating your account.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                    <input
                      type={showResetPassword ? 'text' : 'password'}
                      placeholder="Min 4 characters..."
                      value={resetNewPassword}
                      onChange={(e) => setResetNewPassword(e.target.value)}
                      className="w-full pl-10 pr-10 py-2.5 bg-[var(--bg-inset)] border border-[var(--border-hairline)] rounded-2xl text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-hidden focus:border-[var(--accent-amber)] font-mono transition-colors"
                      required
                      minLength={4}
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetPassword(!showResetPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      {showResetPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                    <input
                      type={showResetPassword ? 'text' : 'password'}
                      placeholder="Re-enter password..."
                      value={resetConfirmPassword}
                      onChange={(e) => setResetConfirmPassword(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-[var(--bg-inset)] border border-[var(--border-hairline)] rounded-2xl text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-hidden focus:border-[var(--accent-amber)] font-mono transition-colors"
                      required
                      minLength={4}
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-4 rounded-2xl font-semibold text-xs bg-[var(--accent-amber)] hover:opacity-90 text-[var(--accent-primary-fg)] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-[var(--accent-primary-fg)]/30 border-t-[var(--accent-primary-fg)] rounded-full animate-spin" />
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
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                >
                  ← Back to Sign In
                </button>
              </div>
            </form>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-4 py-4 text-center text-xs text-[var(--text-muted)] flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-[var(--border-hairline)]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[var(--accent-primary)]" />
          <span>Local Storage Partitioning • Isolated User States</span>
        </div>
        <span className="font-mono text-[11px] text-[var(--text-muted)]">
          Zenith • Quiet Discipline & Habit System
        </span>
      </footer>
    </div>
  );
};
