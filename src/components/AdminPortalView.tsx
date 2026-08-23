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
      <div className="p-8 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-center space-y-4 max-w-xl mx-auto my-12">
        <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-400 mx-auto flex items-center justify-center">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Access Restricted: Admin Authority Required
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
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
      <div className="p-6 rounded-2xl bg-gradient-to-r from-amber-500/10 via-cyan-500/10 to-indigo-500/10 border border-amber-500/30 dark:border-amber-500/20 backdrop-blur-md relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-amber-500/20 text-amber-500 border border-amber-500/30">
                <Crown className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-bold tracking-widest uppercase text-amber-600 dark:text-amber-400">
                Root Administrator Command Center
              </span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              User Accounts & Registry Management
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-2xl">
              Privileged view for <strong>Akash Sharma</strong>. You have exclusive authority to inspect registered accounts, view total counts, and securely delete user records & isolated workspaces.
            </p>
          </div>

          {/* Metric Counter Card */}
          <div className="flex items-center gap-3">
            <div className="px-5 py-3.5 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 shadow-md flex items-center gap-3">
              <div className="p-3 rounded-xl bg-cyan-500/15 text-cyan-600 dark:text-cyan-400">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400">
                  Total Registered Accounts
                </p>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-black font-mono text-cyan-600 dark:text-cyan-400">
                    {accounts.length}
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-500">Live Active</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-3.5 rounded-2xl text-xs font-bold bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-600 hover:to-indigo-700 text-white shadow-lg shadow-cyan-500/20 flex items-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add User</span>
            </button>
          </div>
        </div>
      </div>

      {/* Notification Toast */}
      {noticeMessage && (
        <div className={`p-4 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-md ${
          noticeMessage.type === 'success'
            ? 'bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
            : 'bg-rose-50 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-300'
        }`}>
          {noticeMessage.type === 'success' ? <Check className="w-4 h-4 text-emerald-500 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />}
          <span>{noticeMessage.text}</span>
        </div>
      )}

      {/* Search & Filtering Bar */}
      <div className="p-4 rounded-2xl bg-white/85 dark:bg-[#0b1329]/80 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by User ID, Name, Email, or Username..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={selectedArchetypeFilter}
            onChange={(e) => setSelectedArchetypeFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-cyan-500"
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
              className={`p-5 rounded-2xl backdrop-blur-md border transition-all relative group flex flex-col justify-between gap-4 ${
                isSelf 
                  ? 'bg-amber-500/[0.04] dark:bg-amber-500/[0.03] border-amber-500/40 shadow-sm' 
                  : 'bg-white/85 dark:bg-[#0b1329]/80 border-slate-200/80 dark:border-slate-800/80 hover:border-cyan-500/40 shadow-xs'
              }`}
            >
              {/* Account Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  {acc.avatar ? (
                    <img 
                      src={acc.avatar} 
                      alt={acc.name} 
                      className="w-11 h-11 rounded-xl object-cover border border-slate-300 dark:border-slate-700 shadow-xs" 
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-600 text-white font-black text-sm flex items-center justify-center shadow-xs">
                      {acc.name[0]}
                    </div>
                  )}

                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {acc.name}
                      </h3>
                      {isAccAdmin ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 uppercase">
                          <Crown className="w-3 h-3" /> Admin
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 uppercase">
                          User
                        </span>
                      )}
                      {isSelf && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
                          You
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                      {acc.email}
                    </p>
                  </div>
                </div>

                <span className="text-xs px-2.5 py-1 rounded-lg bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800 text-cyan-700 dark:text-cyan-300 font-semibold capitalize">
                  {acc.accountType || 'general'}
                </span>
              </div>

              {/* Account Metadata Details */}
              <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl border border-slate-200/60 dark:border-slate-800">
                <div>
                  <span className="text-[10px] text-slate-400 block font-sans uppercase font-bold">Unique ID</span>
                  <span className="text-cyan-600 dark:text-cyan-400 truncate block font-medium" title={acc.id}>
                    {acc.id}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-sans uppercase font-bold">Password</span>
                  <div className="flex items-center gap-1.5">
                    <span>{isPassShown ? (acc.password || 'password123') : '••••••••'}</span>
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility(acc.id)}
                      className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                      title={isPassShown ? 'Hide password' : 'View password'}
                    >
                      {isPassShown ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-sans uppercase font-bold">Progress</span>
                  <span className="text-amber-500 font-semibold">
                    Lvl {acc.level || 1} • {acc.xp || 0} XP
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-sans uppercase font-bold">Active Streak</span>
                  <span className="text-orange-500 font-semibold">
                    {acc.currentStreak} Days
                  </span>
                </div>
              </div>

              {/* Action Bar */}
              <div className="flex items-center justify-between pt-1 border-t border-slate-200/60 dark:border-slate-800">
                <span className="text-[11px] text-slate-400">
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
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800 transition-colors flex items-center gap-1"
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
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors flex items-center gap-1"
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
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 transition-colors flex items-center gap-1"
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
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md p-6 rounded-2xl bg-white dark:bg-[#0b1329] border border-rose-300 dark:border-rose-800/80 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <div className="p-3 rounded-xl bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Delete User Account
                </h3>
                <p className="text-xs text-slate-500">
                  Permanent data erasure action
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Are you sure you want to permanently delete user <strong>"{accountToDelete.name}"</strong> ({accountToDelete.email})? This will immediately purge their isolated habit history, scheduled tasks, and level progress.
            </p>

            <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 text-xs font-mono text-slate-700 dark:text-slate-300 space-y-1">
              <p>User ID: <span className="text-cyan-600 dark:text-cyan-400">{accountToDelete.id}</span></p>
              <p>Archetype: <span className="capitalize">{accountToDelete.accountType || 'general'}</span></p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Type <span className="font-mono text-rose-500 font-bold">DELETE</span> to confirm:
              </label>
              <input
                type="text"
                value={confirmInput}
                onChange={(e) => setConfirmInput(e.target.value)}
                placeholder="DELETE"
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setAccountToDelete(null);
                  setConfirmInput('');
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmInput !== 'DELETE'}
                onClick={handleDeleteConfirm}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:pointer-events-none text-white shadow-md shadow-rose-600/20 transition-all flex items-center gap-1.5"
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
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleCreateFromAdmin} className="w-full max-w-md p-6 rounded-2xl bg-white dark:bg-[#0b1329] border border-cyan-300 dark:border-cyan-800/80 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-cyan-100 dark:bg-cyan-950 text-cyan-600 dark:text-cyan-400">
                  <UserPlus className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Create User from Admin
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-500">
              New user will receive a clean slate workspace where they define their habits from scratch.
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Full Name</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Jordan Lee"
                  className="w-full mt-1 px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-cyan-500 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Email or Unique ID</label>
                <input
                  type="text"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="e.g. jordan.lee@example.com"
                  className="w-full mt-1 px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-cyan-500 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Password</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full mt-1 px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-cyan-500 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Focus Archetype</label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as any)}
                  className="w-full mt-1 px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-cyan-500 text-slate-900 dark:text-white font-semibold"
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
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-cyan-600 hover:bg-cyan-700 text-white shadow-md"
              >
                Create User
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Admin Reset Password Modal */}
      {accountToReset && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form 
            onSubmit={handleAdminResetPassword}
            className="w-full max-w-md p-6 rounded-2xl bg-white dark:bg-[#0b1329] border border-amber-300 dark:border-amber-800/80 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Reset User Password
                  </h3>
                  <p className="text-xs text-slate-400 font-mono">
                    {accountToReset.name} ({accountToReset.email})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAccountToReset(null)}
                className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              As Administrator, you can set a new direct password for this account. The user will immediately be able to log in with this new password.
            </p>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={4}
                value={adminResetPass}
                onChange={(e) => setAdminResetPass(e.target.value)}
                placeholder="Enter new password (min 4 characters)..."
                className="w-full mt-1 px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-amber-500 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAccountToReset(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-md flex items-center gap-1.5"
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
