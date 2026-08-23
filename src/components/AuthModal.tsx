import React, { useState, useEffect } from 'react';
import { UserProfile } from '../types';
import { 
  X, 
  Mail, 
  Lock, 
  User, 
  Eye, 
  EyeOff, 
  Sparkles, 
  ShieldCheck, 
  Zap, 
  Compass, 
  CheckCircle2,
  Users,
  LogOut,
  PlusCircle,
  Trash2,
  ChevronRight,
  KeyRound,
  ShieldAlert,
  Crown
} from 'lucide-react';
import { 
  ACCOUNT_TYPES, 
  AccountTypeOption, 
  getAllRegisteredAccounts, 
  authenticateUser, 
  registerNewUser, 
  deleteAccount,
  changeUserPassword,
  resetUserPassword,
  isAdminUser
} from '../services/authService';
import { playHapticClick } from '../services/soundService';
import { signInWithGoogle } from '../firebase/auth';
import { syncUserProfileToFirestore, fetchUserProfileFromFirestore } from '../firebase/firestore';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile | null;
  onLoginSuccess?: (user: UserProfile) => void;
  onAuthSuccess?: (user: UserProfile) => void;
  onTriggerGCalConnect?: () => void;
  onLogout?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onLoginSuccess,
  onAuthSuccess,
  onTriggerGCalConnect,
  onLogout,
}) => {
  const isAdmin = isAdminUser(currentUser);
  const [tab, setTab] = useState<'profile' | 'change_password' | 'switch' | 'signin' | 'signup' | 'reset'>('profile');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [accountType, setAccountType] = useState<AccountTypeOption['type']>('engineer');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<UserProfile[]>(() => getAllRegisteredAccounts());

  // Password Change & Reset State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  useEffect(() => {
    if (isOpen) {
      setAccounts(getAllRegisteredAccounts());
      if (currentUser) {
        setTab('profile');
      } else {
        setTab('signin');
      }
      setError(null);
      setSuccessMessage(null);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    }
  }, [isOpen, currentUser]);

  if (!isOpen) return null;

  const handleSuccess = (u: UserProfile) => {
    if (onLoginSuccess) onLoginSuccess(u);
    if (onAuthSuccess) onAuthSuccess(u);
  };

  const handleGoogleSignInModal = async () => {
    setError(null);
    playHapticClick('thock');

    try {
      const { user } = await signInWithGoogle();
      const existing = await fetchUserProfileFromFirestore(user.id);
      const mergedUser = existing ? { ...user, ...existing } : user;
      await syncUserProfileToFirestore(mergedUser);
      setSuccessMessage(`Authenticated with Google! Welcome ${mergedUser.name}`);
      setTimeout(() => {
        handleSuccess(mergedUser);
        onClose();
      }, 500);
    } catch (err: any) {
      console.error('Google Sign-In Modal failure:', err);
      setError(err.message || 'Google Authentication cancelled or failed.');
    }
  };

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    playHapticClick('thock');

    const result = authenticateUser(identifier, password);
    if (result.success && result.user) {
      setSuccessMessage(`Welcome back, ${result.user.name}!`);
      setTimeout(() => {
        handleSuccess(result.user!);
        onClose();
      }, 500);
    } else {
      setError(result.error || 'Invalid credentials.');
    }
  };

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    playHapticClick('thock');

    const result = registerNewUser({
      name,
      emailOrId: identifier,
      password,
      accountType,
    });

    if (result.success && result.user) {
      setSuccessMessage(`Fresh ${result.user.accountType?.toUpperCase()} workspace generated for ${result.user.name}!`);
      setAccounts(getAllRegisteredAccounts());
      setTimeout(() => {
        handleSuccess(result.user!);
        onClose();
      }, 600);
    } else {
      setError(result.error || 'Registration failed.');
    }
  };

  const handleQuickSwitch = (acc: UserProfile) => {
    if (!isAdmin) {
      setError('Access restricted to Administrator.');
      return;
    }
    playHapticClick('thock');
    const result = authenticateUser(acc.id, acc.password || 'password123');
    if (result.success && result.user) {
      setSuccessMessage(`Switched to ${acc.name}! Loading isolated data...`);
      setTimeout(() => {
        handleSuccess(result.user!);
        onClose();
      }, 400);
    }
  };

  const handleChangePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (!currentUser) return;

    if (newPassword.length < 4) {
      setError('New password must be at least 4 characters long.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setError('New passwords do not match.');
      return;
    }

    const res = changeUserPassword(currentUser.id, currentPassword, newPassword);
    if (res.success) {
      playHapticClick('thock');
      setSuccessMessage(res.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } else {
      setError(res.message);
    }
  };

  const handleResetPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (newPassword.length < 4) {
      setError('New password must be at least 4 characters long.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setError('New passwords do not match.');
      return;
    }

    const res = resetUserPassword(identifier, newPassword);
    if (res.success) {
      playHapticClick('thock');
      setSuccessMessage(res.message);
      setTimeout(() => {
        setTab('signin');
      }, 1000);
    } else {
      setError(res.message);
    }
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!isAdmin) {
      setError('Only administrator can delete user profiles.');
      return;
    }
    if (window.confirm('Delete this user profile and its isolated workspace?')) {
      deleteAccount(id);
      setAccounts(getAllRegisteredAccounts());
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-lg bg-white dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden p-6 sm:p-8 transition-all">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Brand Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-cyan-500 via-indigo-600 to-sky-500 flex items-center justify-center text-white shadow-lg shadow-cyan-500/25">
            <Compass className="w-5 h-5 stroke-[2.4]" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <span>Account & Security</span>
              {isAdmin && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-400/30 flex items-center gap-1 font-mono">
                  <Crown className="w-3 h-3 text-amber-400" /> Admin
                </span>
              )}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {currentUser ? `Signed in as ${currentUser.name}` : 'Isolated user workspaces & credentials'}
            </p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex p-1 mb-5 bg-slate-100 dark:bg-slate-900/80 rounded-2xl border border-slate-200/80 dark:border-slate-800">
          {currentUser ? (
            <>
              <button
                type="button"
                onClick={() => { setTab('profile'); setError(null); setSuccessMessage(null); }}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                  tab === 'profile'
                    ? 'bg-white dark:bg-[#0b1329] text-cyan-600 dark:text-cyan-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Profile</span>
              </button>

              <button
                type="button"
                onClick={() => { setTab('change_password'); setError(null); setSuccessMessage(null); }}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                  tab === 'change_password'
                    ? 'bg-white dark:bg-[#0b1329] text-amber-600 dark:text-amber-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Password</span>
              </button>

              {/* Quick Access / Switcher ONLY for Admin after Login */}
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => { setTab('switch'); setError(null); setSuccessMessage(null); }}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                    tab === 'switch'
                      ? 'bg-white dark:bg-[#0b1329] text-indigo-600 dark:text-indigo-400 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Admin Switch</span>
                </button>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => { setTab('signin'); setError(null); setSuccessMessage(null); }}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                  tab === 'signin'
                    ? 'bg-white dark:bg-[#0b1329] text-cyan-600 dark:text-cyan-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>

              <button
                type="button"
                onClick={() => { setTab('signup'); setError(null); setSuccessMessage(null); }}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                  tab === 'signup'
                    ? 'bg-white dark:bg-[#0b1329] text-cyan-600 dark:text-cyan-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Sign Up</span>
              </button>

              <button
                type="button"
                onClick={() => { setTab('reset'); setError(null); setSuccessMessage(null); }}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                  tab === 'reset'
                    ? 'bg-white dark:bg-[#0b1329] text-amber-600 dark:text-amber-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </>
          )}
        </div>

        {/* Status Alerts */}
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-500 font-medium">
            {error}
          </div>
        )}
        {successMessage && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-400 font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            {successMessage}
          </div>
        )}

        {/* TAB: PROFILE VIEW */}
        {tab === 'profile' && currentUser && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex items-center gap-3.5">
              {currentUser.avatar ? (
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-12 h-12 rounded-2xl object-cover border-2 border-cyan-500/40"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-500 to-indigo-600 text-white font-bold text-base flex items-center justify-center">
                  {currentUser.name[0]}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {currentUser.name}
                  </p>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20 uppercase tracking-wider">
                    {currentUser.accountType || currentUser.tier}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5 truncate">
                  {currentUser.email}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 block uppercase font-semibold">User ID</span>
                <span className="font-mono font-bold text-cyan-600 dark:text-cyan-400">{currentUser.id}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 block uppercase font-semibold">Streak</span>
                <span className="font-bold text-orange-500 font-mono">{currentUser.currentStreak} Days</span>
              </div>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setTab('change_password')}
                className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 flex items-center justify-center gap-2 transition-all"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Change Password</span>
              </button>

              {onLogout && (
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    onClose();
                  }}
                  className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold text-rose-500 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 flex items-center justify-center gap-2 transition-all"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* TAB: CHANGE PASSWORD (For Logged-in Users) */}
        {tab === 'change_password' && currentUser && (
          <form onSubmit={handleChangePasswordSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Current Password
              </label>
              <input
                type="password"
                placeholder="Enter current password..."
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white font-mono focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                New Password (min 4 characters)
              </label>
              <input
                type="password"
                placeholder="Enter new password..."
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white font-mono focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                required
                minLength={4}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                placeholder="Re-type new password..."
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white font-mono focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                required
                minLength={4}
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Update Password</span>
            </button>
          </form>
        )}

        {/* TAB: ADMIN-ONLY PROFILE SWITCHER */}
        {tab === 'switch' && isAdmin && (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-semibold text-amber-500 flex items-center gap-1">
                <Crown className="w-3 h-3 text-amber-400" /> Admin Quick Access Accounts
              </span>
              <span className="text-[10px] text-slate-400">
                {accounts.length} Registered
              </span>
            </div>

            <div className="max-h-64 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
              {accounts.map((acc) => {
                const isCurrent = currentUser?.id === acc.id;
                return (
                  <div
                    key={acc.id}
                    onClick={() => handleQuickSwitch(acc)}
                    className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-3 cursor-pointer group ${
                      isCurrent
                        ? 'bg-cyan-500/10 border-cyan-500/50'
                        : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-cyan-400'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={acc.avatar}
                        alt={acc.name}
                        className="w-8 h-8 rounded-full object-cover border border-slate-300 dark:border-slate-700 shrink-0"
                        referrerPolicy="no-referrer"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate group-hover:text-cyan-400">
                            {acc.name}
                          </p>
                          {isCurrent && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-500">
                              Active
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400 font-mono truncate">
                          {acc.id} • {acc.email}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {!isCurrent && (
                        <button
                          type="button"
                          onClick={(e) => handleDelete(e, acc.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-cyan-400 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB: SIGN IN */}
        {tab === 'signin' && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={handleGoogleSignInModal}
              className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2.5 border border-slate-200 cursor-pointer"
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
              <span>Continue with Google (Firebase)</span>
            </button>

            <div className="flex items-center gap-2">
              <div className="h-px bg-slate-200 dark:bg-slate-800 flex-1" />
              <span className="text-[10px] uppercase font-mono text-slate-400 font-semibold">or custom ID</span>
              <div className="h-px bg-slate-200 dark:bg-slate-800 flex-1" />
            </div>

            <form onSubmit={handleSignIn} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Unique User ID / Email / Username
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="e.g. akashst1001@gmail.com"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white font-mono focus:outline-hidden focus:ring-2 focus:ring-cyan-500/50"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setTab('reset')}
                  className="text-[11px] text-cyan-500 hover:underline"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white font-mono focus:outline-hidden focus:ring-2 focus:ring-cyan-500/50"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-600 hover:to-indigo-700 shadow-lg shadow-cyan-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer mt-1"
            >
              <Sparkles className="w-4 h-4" />
              <span>Sign In & Load Workspace</span>
            </button>
          </form>
        </div>
        )}

        {/* TAB: CREATE ACCOUNT */}
        {tab === 'signup' && (
          <form onSubmit={handleSignUp} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  placeholder="Akash Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-cyan-500/50"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Unique User ID / Email
                </label>
                <input
                  type="text"
                  placeholder="akash_dev"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white font-mono focus:outline-hidden focus:ring-2 focus:ring-cyan-500/50"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Password
              </label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white font-mono focus:outline-hidden focus:ring-2 focus:ring-cyan-500/50"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Select Account Archetype
              </label>
              <select
                value={accountType}
                onChange={(e) => setAccountType(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-cyan-500/50"
              >
                {ACCOUNT_TYPES.map(t => (
                  <option key={t.type} value={t.type}>
                    {t.icon} {t.title} - {t.badge}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-lg shadow-emerald-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer mt-1"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Create Account & Fresh Workspace</span>
            </button>
          </form>
        )}

        {/* TAB: RESET PASSWORD */}
        {tab === 'reset' && (
          <form onSubmit={handleResetPasswordSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                User ID or Registered Email
              </label>
              <input
                type="text"
                placeholder="e.g. akashst1001@gmail.com"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white font-mono focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                New Password (min 4 characters)
              </label>
              <input
                type="password"
                placeholder="Enter new password..."
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white font-mono focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                required
                minLength={4}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                placeholder="Re-type new password..."
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white font-mono focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
                required
                minLength={4}
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Reset & Update Password</span>
            </button>
          </form>
        )}

        {/* Footer */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
          <span className="flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Isolated Storage per Account
          </span>
          {onTriggerGCalConnect && (
            <button
              type="button"
              onClick={() => {
                onTriggerGCalConnect();
                onClose();
              }}
              className="text-cyan-500 hover:underline font-medium"
            >
              Google Workspace OAuth
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
