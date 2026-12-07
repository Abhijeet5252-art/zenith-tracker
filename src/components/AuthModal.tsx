import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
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
    <div className="modal-overlay fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="modal-content relative w-full max-w-lg bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-2xl shadow-2xl overflow-hidden p-6 sm:p-8 transition-colors"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-inset)] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Brand Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/25 flex items-center justify-center text-[var(--accent-primary)]">
            <Compass className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <h2 className="text-lg font-display font-semibold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
              <span>Account & Security</span>
              {isAdmin && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] border border-[var(--accent-amber)]/30 flex items-center gap-1 font-mono">
                  <Crown className="w-3 h-3" /> Admin
                </span>
              )}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {currentUser ? `Signed in as ${currentUser.name}` : 'Isolated user workspaces & credentials'}
            </p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex p-1 mb-5 bg-[var(--bg-inset)] rounded-xl border border-[var(--border-hairline)]">
          {currentUser ? (
            <>
              <button
                type="button"
                onClick={() => { setTab('profile'); setError(null); setSuccessMessage(null); }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                  tab === 'profile'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Profile</span>
              </button>

              <button
                type="button"
                onClick={() => { setTab('change_password'); setError(null); setSuccessMessage(null); }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                  tab === 'change_password'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-amber)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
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
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                    tab === 'switch'
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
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
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                  tab === 'signin'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>

              <button
                type="button"
                onClick={() => { setTab('signup'); setError(null); setSuccessMessage(null); }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                  tab === 'signup'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Sign Up</span>
              </button>

              <button
                type="button"
                onClick={() => { setTab('reset'); setError(null); setSuccessMessage(null); }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                  tab === 'reset'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-amber)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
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
          <div className="mb-4 p-3 rounded-xl bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/30 text-xs text-[var(--accent-primary)] font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {successMessage}
          </div>
        )}

        {/* TAB: PROFILE VIEW */}
        {tab === 'profile' && currentUser && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] flex items-center gap-3.5">
              {currentUser.avatar ? (
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-12 h-12 rounded-xl object-cover border border-[var(--accent-primary)]/40"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] font-bold text-base flex items-center justify-center">
                  {currentUser.name[0]}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                    {currentUser.name}
                  </p>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/25 uppercase tracking-wider">
                    {currentUser.accountType || currentUser.tier}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)] font-mono mt-0.5 truncate">
                  {currentUser.email}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-3 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)]">
                <span className="text-[10px] text-[var(--text-muted)] block uppercase font-semibold">User ID</span>
                <span className="font-mono font-bold text-[var(--accent-primary)]">{currentUser.id}</span>
              </div>
              <div className="p-3 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)]">
                <span className="text-[10px] text-[var(--text-muted)] block uppercase font-semibold">Streak</span>
                <span className="font-bold text-[var(--accent-amber)] font-mono tabular-nums">{currentUser.currentStreak} Days</span>
              </div>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setTab('change_password')}
                className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold text-[var(--accent-amber)] bg-[var(--accent-amber-soft)] hover:opacity-90 border border-[var(--accent-amber)]/25 flex items-center justify-center gap-2 transition-opacity"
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
                  className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold text-red-500 bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 flex items-center justify-center gap-2 transition-colors"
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
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Current Password
              </label>
              <input
                type="password"
                placeholder="Enter current password..."
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--bg-inset)] border border-[var(--border-strong)] rounded-xl text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] font-mono focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-amber)]/40"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                New Password (min 4 characters)
              </label>
              <input
                type="password"
                placeholder="Enter new password..."
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--bg-inset)] border border-[var(--border-strong)] rounded-xl text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] font-mono focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-amber)]/40"
                required
                minLength={4}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                placeholder="Re-type new password..."
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--bg-inset)] border border-[var(--border-strong)] rounded-xl text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] font-mono focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-amber)]/40"
                required
                minLength={4}
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-[#0d0f0e] bg-[var(--accent-amber)] hover:opacity-90 transition-opacity flex items-center justify-center gap-2 cursor-pointer mt-2"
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
              <span className="text-[11px] font-semibold text-[var(--accent-amber)] flex items-center gap-1">
                <Crown className="w-3 h-3" /> Admin Quick Access Accounts
              </span>
              <span className="text-[10px] text-[var(--text-muted)] tabular-nums">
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
                    className={`p-3 rounded-xl border transition-colors flex items-center justify-between gap-3 cursor-pointer group ${
                      isCurrent
                        ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]/40'
                        : 'bg-[var(--bg-inset)] border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={acc.avatar}
                        alt={acc.name}
                        className="w-8 h-8 rounded-full object-cover border border-[var(--border-strong)] shrink-0"
                        referrerPolicy="no-referrer"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-[var(--text-primary)] truncate group-hover:text-[var(--accent-primary)] transition-colors">
                            {acc.name}
                          </p>
                          {isCurrent && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                              Active
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-[var(--text-muted)] font-mono truncate">
                          {acc.id} • {acc.email}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {!isCurrent && (
                        <button
                          type="button"
                          onClick={(e) => handleDelete(e, acc.id)}
                          className="p-1.5 text-[var(--text-muted)] hover:text-red-500 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <ChevronRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] group-hover:translate-x-0.5 transition-all" />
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
              className="w-full py-2.5 px-4 rounded-xl bg-[var(--bg-inset)] hover:bg-[var(--bg-canvas)] text-[var(--text-primary)] font-semibold text-xs transition-colors flex items-center justify-center gap-2.5 border border-[var(--border-strong)] cursor-pointer"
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
              <div className="h-px bg-[var(--border-hairline)] flex-1" />
              <span className="text-[10px] uppercase font-mono text-[var(--text-muted)] font-semibold">or custom ID</span>
              <div className="h-px bg-[var(--border-hairline)] flex-1" />
            </div>

            <form onSubmit={handleSignIn} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Unique User ID / Email / Username
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    placeholder="e.g. akashst1001@gmail.com"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-[var(--bg-inset)] border border-[var(--border-strong)] rounded-xl text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] font-mono focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-primary)]/40"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-[var(--text-secondary)]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setTab('reset')}
                    className="text-[11px] text-[var(--accent-primary)] hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 bg-[var(--bg-inset)] border border-[var(--border-strong)] rounded-xl text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] font-mono focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-primary)]/40"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-xl text-xs font-bold text-[var(--accent-primary-fg)] bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] transition-colors flex items-center justify-center gap-2 cursor-pointer mt-1"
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
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  placeholder="Akash Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--bg-inset)] border border-[var(--border-strong)] rounded-xl text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-primary)]/40"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Unique User ID / Email
                </label>
                <input
                  type="text"
                  placeholder="akash_dev"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--bg-inset)] border border-[var(--border-strong)] rounded-xl text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] font-mono focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-primary)]/40"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Password
              </label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--bg-inset)] border border-[var(--border-strong)] rounded-xl text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] font-mono focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-primary)]/40"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Select Account Archetype
              </label>
              <select
                value={accountType}
                onChange={(e) => setAccountType(e.target.value as any)}
                className="w-full px-3 py-2 bg-[var(--bg-inset)] border border-[var(--border-strong)] rounded-xl text-xs text-[var(--text-primary)] focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-primary)]/40"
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
              className="w-full py-3 px-4 rounded-xl text-xs font-bold text-[var(--accent-primary-fg)] bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] transition-colors flex items-center justify-center gap-2 cursor-pointer mt-1"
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
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                User ID or Registered Email
              </label>
              <input
                type="text"
                placeholder="e.g. akashst1001@gmail.com"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--bg-inset)] border border-[var(--border-strong)] rounded-xl text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] font-mono focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-amber)]/40"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                New Password (min 4 characters)
              </label>
              <input
                type="password"
                placeholder="Enter new password..."
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--bg-inset)] border border-[var(--border-strong)] rounded-xl text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] font-mono focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-amber)]/40"
                required
                minLength={4}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                placeholder="Re-type new password..."
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--bg-inset)] border border-[var(--border-strong)] rounded-xl text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] font-mono focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-amber)]/40"
                required
                minLength={4}
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-[#0d0f0e] bg-[var(--accent-amber)] hover:opacity-90 transition-opacity flex items-center justify-center gap-2 cursor-pointer mt-2"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Reset & Update Password</span>
            </button>
          </form>
        )}

        {/* Footer */}
        <div className="mt-4 pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
          <span className="flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            Isolated Storage per Account
          </span>
          {onTriggerGCalConnect && (
            <button
              type="button"
              onClick={() => {
                onTriggerGCalConnect();
                onClose();
              }}
              className="text-[var(--accent-primary)] hover:underline font-medium"
            >
              Google Workspace OAuth
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
};
