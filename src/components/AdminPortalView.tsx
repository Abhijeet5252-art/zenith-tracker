import React, { useState } from 'react';
import { UserProfile } from '../types';
import { 
  ShieldCheck, 
  Users, 
  Trash2, 
  Search, 
  Sparkles, 
  Crown, 
  Key, 
  Mail, 
  Calendar, 
  AlertTriangle, 
  Check, 
  UserPlus, 
  Eye, 
  EyeOff, 
  Database,
  Lock,
  ArrowRight,
  KeyRound
} from 'lucide-react';
import { 
  getAllRegisteredAccounts, 
  deleteUserAccountByAdmin, 
  saveAccountToRegistry,
  isAdminUser,
  resetUserPassword,
  ACCOUNT_TYPES
} from '../services/authService';
import { playHapticClick } from '../services/soundService';

interface AdminPortalViewProps {
  currentUser: UserProfile | null;
  onSelectUserToLogin?: (user: UserProfile) => void;
  onSwitchToUser?: (user: UserProfile) => void;
  highContrast?: boolean;
}

export const AdminPortalView: React.FC<AdminPortalViewProps> = ({
  currentUser,
  onSelectUserToLogin,
  onSwitchToUser,
  highContrast = false,
}) => {
  const handleUserSwitch = onSwitchToUser || onSelectUserToLogin;
  const [accounts, setAccounts] = useState<UserProfile[]>(() => getAllRegisteredAccounts());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArchetypeFilter, setSelectedArchetypeFilter] = useState<string>('all');
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});
  const [accountToDelete, setAccountToDelete] = useState<UserProfile | null>(null);
  const [confirmInput, setConfirmInput] = useState('');
  const [noticeMessage, setNoticeMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Quick Account Creator in Admin Portal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newType, setNewType] = useState<UserProfile['accountType']>('engineer');

  // Admin Password Reset Modal
  const [accountToReset, setAccountToReset] = useState<UserProfile | null>(null);
  const [adminResetPass, setAdminResetPass] = useState('');

  const isAdmin = isAdminUser(currentUser);

  if (!isAdmin) {
    return (
      <div className="p-8 rounded-3xl bg-rose-500/10 border border-rose-500/25 text-center space-y-4 max-w-xl mx-auto my-12">
        <div className="w-12 h-12 rounded-2xl bg-rose-500/15 text-rose-500 mx-auto flex items-center justify-center">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
          Access Restricted: Admin Authority Required
        </h2>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          The User Directory and Account Governance system is strictly confidential and reserved for the Root Administrator (<strong>akashst1001@gmail.com</strong>).
        </p>
      </div>
    );
  }

  const refreshAccounts = () => {
    setAccounts(getAllRegisteredAccounts());
  };

  const filteredAccounts = accounts.filter(acc => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = 
      !q ||
      acc.name.toLowerCase().includes(q) ||
      acc.email.toLowerCase().includes(q) ||
      acc.id.toLowerCase().includes(q) ||
      (acc.username && acc.username.toLowerCase().includes(q));

    const matchesType = selectedArchetypeFilter === 'all' || acc.accountType === selectedArchetypeFilter;

    return matchesSearch && matchesType;
  });

  const handleDeleteConfirm = () => {
    if (!accountToDelete) return;

    if (accountToDelete.id === currentUser?.id) {
      setNoticeMessage({ type: 'error', text: 'You cannot delete your own active root administrator account from here.' });
      setTimeout(() => setNoticeMessage(null), 4000);
      setAccountToDelete(null);
      return;
    }

    playHapticClick('thock');
    const res = deleteUserAccountByAdmin(currentUser, accountToDelete.id);

    if (res.success) {
      setNoticeMessage({ type: 'success', text: `Account "${accountToDelete.name}" (${accountToDelete.id}) permanently deleted.` });
      refreshAccounts();
    } else {
      setNoticeMessage({ type: 'error', text: res.message });
    }

    setAccountToDelete(null);
    setConfirmInput('');
    setTimeout(() => setNoticeMessage(null), 4000);
  };

  const togglePasswordVisibility = (userId: string) => {
    setShowPasswords(prev => ({ ...prev, [userId]: !prev[userId] }));
  };

  const handleCreateFromAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim() || !newPassword) {
      setNoticeMessage({ type: 'error', text: 'Please fill in all fields.' });
      return;
    }

    const uniqueId = `user-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const userToSave: UserProfile = {
      id: uniqueId,
      name: newName.trim(),
      email: newEmail.trim().toLowerCase(),
      username: newEmail.includes('@') ? newEmail.split('@')[0] : newEmail,
      password: newPassword,
      role: 'user',
      accountType: newType,
      avatar: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80`,
      tier: 'Pro',
      currentStreak: 0,
      longestStreak: 0,
      totalFocusMinutes: 0,
      joinedDate: new Date().toISOString().slice(0, 10),
      xp: 0,
      level: 1,
      rank: 'Novice',
      streakFreezes: 1,
      streakFreezesUsed: 0,
    };

    saveAccountToRegistry(userToSave);
    refreshAccounts();
    setShowCreateModal(false);
    setNewName('');
    setNewEmail('');
    setNewPassword('');
    setNoticeMessage({ type: 'success', text: `New user "${userToSave.name}" created with pristine workspace (0 habits).` });
    setTimeout(() => setNoticeMessage(null), 4000);
  };

  const handleAdminResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountToReset) return;
    if (adminResetPass.length < 4) {
      setNoticeMessage({ type: 'error', text: 'Password must be at least 4 characters.' });
      return;
    }

    const res = resetUserPassword(accountToReset.id, adminResetPass);
    if (res.success) {
      playHapticClick('thock');
      setNoticeMessage({ type: 'success', text: `Password successfully updated for ${accountToReset.name}.` });
      refreshAccounts();
      setAccountToReset(null);
      setAdminResetPass('');
    } else {
      setNoticeMessage({ type: 'error', text: res.message });
    }
    setTimeout(() => setNoticeMessage(null), 4000);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Banner with Total Accounts Count for Admin Only */}
      <div className={`p-6 rounded-3xl bg-[var(--bg-surface)] border relative overflow-hidden ${
        highContrast ? 'border-[var(--border-strong)]' : 'border-[var(--border-hairline)]'
      }`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] border border-[var(--accent-amber)]/25">
                <Crown className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-semibold tracking-widest uppercase text-[var(--accent-amber)]">
                Root Administrator Command Center
              </span>
            </div>
            <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] tracking-tight">
              User Accounts & Registry Management
            </h1>
            <p className="text-xs text-[var(--text-secondary)] max-w-2xl">
              Privileged view for <strong>Akash Sharma</strong>. Inspect registered accounts, view total counts, and manage user records & isolated workspaces.
            </p>
          </div>

          {/* Metric Counter Card */}
          <div className="flex items-center gap-3">
            <div className="px-5 py-3.5 rounded-2xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] uppercase font-semibold tracking-wider text-[var(--text-muted)]">
                  Total Registered Accounts
                </p>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold font-mono tabular-nums text-[var(--accent-primary)]">
                    {accounts.length}
                  </span>
                  <span className="text-[11px] font-semibold text-[var(--accent-primary)]">Live Active</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-3.5 rounded-2xl text-xs font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] flex items-center gap-2 transition-all"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add User</span>
            </button>
          </div>
        </div>
      </div>

      {/* Notification Toast */}
      {noticeMessage && (
        <div className={`p-4 rounded-2xl text-xs font-semibold flex items-center gap-2 transition-all ${
          noticeMessage.type === 'success'
            ? 'bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/25 text-[var(--accent-primary)]'
            : 'bg-rose-500/10 border border-rose-500/25 text-rose-500'
        }`}>
          {noticeMessage.type === 'success' ? <Check className="w-4 h-4 text-[var(--accent-primary)] shrink-0" /> : <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />}
          <span>{noticeMessage.text}</span>
        </div>
      )}

      {/* Search & Filtering Bar */}
      <div className={`p-4 rounded-2xl bg-[var(--bg-surface)] border flex flex-col sm:flex-row items-center justify-between gap-3 ${
        highContrast ? 'border-[var(--border-strong)]' : 'border-[var(--border-hairline)]'
      }`}>
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by User ID, Name, Email, or Username..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] focus:outline-hidden focus:border-[var(--accent-primary)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={selectedArchetypeFilter}
            onChange={(e) => setSelectedArchetypeFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] text-[var(--text-secondary)] focus:outline-hidden focus:border-[var(--accent-primary)]"
          >
            <option value="all">All Focus Archetypes</option>
            {ACCOUNT_TYPES.map(t => (
              <option key={t.type} value={t.type}>{t.icon} {t.title}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Accounts Directory Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredAccounts.map((acc) => {
          const isAccAdmin = isAdminUser(acc);
          const isSelf = acc.id === currentUser?.id;
          const isPassShown = showPasswords[acc.id] || false;

          return (
            <div 
              key={acc.id}
              className={`p-5 rounded-2xl border transition-all relative group flex flex-col justify-between gap-4 ${
                isSelf 
                  ? 'bg-[var(--accent-amber-soft)]/35 border-[var(--accent-amber)]/40' 
                  : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
              }`}
            >
              {/* Account Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  {acc.avatar ? (
                    <img 
                      src={acc.avatar} 
                      alt={acc.name} 
                      className="w-11 h-11 rounded-xl object-cover border border-[var(--border-hairline)]" 
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] font-display font-semibold text-base flex items-center justify-center">
                      {acc.name[0]}
                    </div>
                  )}

                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                        {acc.name}
                      </h3>
                      {isAccAdmin ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] border border-[var(--accent-amber)]/25 uppercase">
                          <Crown className="w-3 h-3" /> Admin
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--bg-inset)] text-[var(--text-secondary)] border border-[var(--border-hairline)] uppercase">
                          User
                        </span>
                      )}
                      {isSelf && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                          You
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-muted)] font-mono mt-0.5">
                      {acc.email}
                    </p>
                  </div>
                </div>

                <span className="text-xs px-2.5 py-1 rounded-lg bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/20 text-[var(--accent-primary)] font-semibold capitalize">
                  {acc.accountType || 'general'}
                </span>
              </div>

              {/* Account Metadata Details */}
              <div className="grid grid-cols-2 gap-2.5 text-xs font-mono tabular-nums bg-[var(--bg-inset)] p-3 rounded-xl border border-[var(--border-hairline)]">
                <div>
                  <span className="text-[10px] text-[var(--text-muted)] block font-sans uppercase font-semibold">Unique ID</span>
                  <span className="text-[var(--accent-primary)] truncate block font-medium" title={acc.id}>
                    {acc.id}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-[var(--text-muted)] block font-sans uppercase font-semibold">Password</span>
                  <div className="flex items-center gap-1.5 text-[var(--text-primary)]">
                    <span>{isPassShown ? (acc.password || 'password123') : '••••••••'}</span>
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility(acc.id)}
                      className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      title={isPassShown ? 'Hide password' : 'View password'}
                    >
                      {isPassShown ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
                <div>
                  <span className="text-[10px] text-[var(--text-muted)] block font-sans uppercase font-semibold">Deep Work</span>
                  <span className="text-[var(--accent-primary)] font-semibold">
                    {((acc.totalFocusMinutes || 0) / 60).toFixed(1)} hrs
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-[var(--text-muted)] block font-sans uppercase font-semibold">Active Streak</span>
                  <span className="text-[var(--accent-amber)] font-semibold">
                    {acc.currentStreak} Days
                  </span>
                </div>
              </div>

              {/* Action Bar */}
              <div className="flex items-center justify-between pt-2 border-t border-[var(--border-hairline)]">
                <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                  Joined: {acc.joinedDate}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playHapticClick('thock');
                      setAccountToReset(acc);
                      setAdminResetPass('');
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] border border-[var(--accent-amber)]/25 hover:opacity-90 transition-all flex items-center gap-1"
                    title="Change or reset password for this user"
                  >
                    <KeyRound className="w-3 h-3" />
                    <span>Reset Pass</span>
                  </button>

                  {handleUserSwitch && !isSelf && (
                    <button
                      type="button"
                      onClick={() => {
                        playHapticClick('crisp');
                        handleUserSwitch(acc);
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-inset)] hover:border-[var(--border-strong)] border border-[var(--border-hairline)] text-[var(--text-primary)] transition-colors flex items-center gap-1"
                    >
                      <span>Switch Session</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}

                  {/* Admin-Only Delete Account Button */}
                  {!isSelf && (
                    <button
                      type="button"
                      onClick={() => {
                        playHapticClick('thock');
                        setAccountToDelete(acc);
                        setConfirmInput('');
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/25 transition-colors flex items-center gap-1"
                      title="Permanently delete user account and wipe isolated data"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Delete Confirmation Modal */}
      {accountToDelete && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md p-6 rounded-3xl bg-[var(--bg-surface)] border border-rose-500/40 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3 text-rose-500">
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                  Delete User Account
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Permanent data erasure action
                </p>
              </div>
            </div>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Are you sure you want to permanently delete user <strong>"{accountToDelete.name}"</strong> ({accountToDelete.email})? This will immediately purge their isolated habit history and scheduled tasks.
            </p>

            <div className="p-3 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] text-xs font-mono text-[var(--text-secondary)] space-y-1">
              <p>User ID: <span className="text-[var(--accent-primary)]">{accountToDelete.id}</span></p>
              <p>Archetype: <span className="capitalize">{accountToDelete.accountType || 'general'}</span></p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--text-secondary)]">
                Type <span className="font-mono text-rose-500 font-bold">DELETE</span> to confirm:
              </label>
              <input
                type="text"
                value={confirmInput}
                onChange={(e) => setConfirmInput(e.target.value)}
                placeholder="DELETE"
                className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] focus:outline-hidden focus:border-rose-500 text-[var(--text-primary)] font-mono"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setAccountToDelete(null);
                  setConfirmInput('');
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmInput !== 'DELETE'}
                onClick={handleDeleteConfirm}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:pointer-events-none text-white transition-all flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Confirm Permanent Deletion</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Add User Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleCreateFromAdmin} className="w-full max-w-md p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                  <UserPlus className="w-5 h-5" />
                </div>
                <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                  Create User from Admin
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-[var(--text-muted)]">
              New user will receive a clean slate workspace where they define their habits from scratch.
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-[var(--text-secondary)]">Full Name</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Jordan Lee"
                  className="w-full mt-1 px-3 py-2 text-xs rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] focus:outline-hidden focus:border-[var(--accent-primary)] text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[var(--text-secondary)]">Email or Unique ID</label>
                <input
                  type="text"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="e.g. jordan.lee@example.com"
                  className="w-full mt-1 px-3 py-2 text-xs rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] focus:outline-hidden focus:border-[var(--accent-primary)] text-[var(--text-primary)] font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[var(--text-secondary)]">Password</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full mt-1 px-3 py-2 text-xs rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] focus:outline-hidden focus:border-[var(--accent-primary)] text-[var(--text-primary)] font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[var(--text-secondary)]">Focus Archetype</label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as any)}
                  className="w-full mt-1 px-3 py-2 text-xs rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] focus:outline-hidden focus:border-[var(--accent-primary)] text-[var(--text-primary)] font-semibold"
                >
                  {ACCOUNT_TYPES.map(t => (
                    <option key={t.type} value={t.type}>{t.icon} {t.title}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)]"
              >
                Create User
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Admin Reset Password Modal */}
      {accountToReset && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <form 
            onSubmit={handleAdminResetPassword}
            className="w-full max-w-md p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--accent-amber)]/40 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                    Reset User Password
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] font-mono">
                    {accountToReset.name} ({accountToReset.email})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAccountToReset(null)}
                className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              As Administrator, you can set a new direct password for this account. The user will immediately be able to log in with this new password.
            </p>

            <div>
              <label className="text-xs font-semibold text-[var(--text-secondary)]">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={4}
                value={adminResetPass}
                onChange={(e) => setAdminResetPass(e.target.value)}
                placeholder="Enter new password (min 4 characters)..."
                className="w-full mt-1 px-3 py-2 text-xs rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] focus:outline-hidden focus:border-[var(--accent-amber)] text-[var(--text-primary)] font-mono"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAccountToReset(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--accent-amber)] hover:opacity-90 text-[var(--accent-primary-fg)] flex items-center gap-1.5"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Save New Password</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
