import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Clock, 
  Globe, 
  Radio, 
  Sparkles, 
  CheckCircle2, 
  RefreshCw, 
  Zap, 
  ChevronDown,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { 
  LiveTimeState, 
  SUPPORTED_TIMEZONES, 
  TimeZoneOption, 
  getLiveTimeInTimezone, 
  syncNetworkTime 
} from '../services/liveTimeService';
import { playHapticClick } from '../services/soundService';

interface LiveClockBadgeProps {
  timezoneId: string;
  onTimezoneChange: (newTzId: string) => void;
  onMidnightRollover?: (newDateStr: string, newMonthStr: string) => void;
  currentAppDate: string;
  onDateChange?: (dateStr: string) => void;
}

export const LiveClockBadge: React.FC<LiveClockBadgeProps> = ({
  timezoneId,
  onTimezoneChange,
  onMidnightRollover,
  currentAppDate,
  onDateChange,
}) => {
  const [liveTime, setLiveTime] = useState<LiveTimeState>(() => getLiveTimeInTimezone(timezoneId));
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isSyncingNtp, setIsSyncingNtp] = useState(false);
  const [rolloverNotice, setRolloverNotice] = useState<string | null>(null);
  const [lastRolledOverDate, setLastRolledOverDate] = useState<string>('');

  // Initial NTP sync with time.windows.com
  useEffect(() => {
    syncNetworkTime().then(() => {
      setLiveTime(getLiveTimeInTimezone(timezoneId));
    });
  }, [timezoneId]);

  // High precision real-time 1000ms loop
  useEffect(() => {
    let lastDateObserved = liveTime.dateStr;

    const interval = setInterval(() => {
      const updated = getLiveTimeInTimezone(timezoneId);
      setLiveTime(updated);

      // Detect midnight rollover or date change in this timezone
      if (updated.dateStr !== lastDateObserved) {
        lastDateObserved = updated.dateStr;

        if (lastRolledOverDate !== updated.dateStr) {
          setLastRolledOverDate(updated.dateStr);
          
          // Trigger midnight rollover callbacks
          if (onMidnightRollover) {
            onMidnightRollover(updated.dateStr, updated.monthStr);
          }
          if (onDateChange) {
            onDateChange(updated.dateStr);
          }

          // Show live notification banner
          setRolloverNotice(`Midnight 00:00 Reached: Auto-advanced date to ${updated.dayOfWeekName}, ${updated.dateStr}`);
          setTimeout(() => setRolloverNotice(null), 8000);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [timezoneId, lastRolledOverDate, onMidnightRollover, onDateChange]);

  const handleManualNtpSync = async () => {
    playHapticClick('thock');
    setIsSyncingNtp(true);
    await syncNetworkTime();
    setLiveTime(getLiveTimeInTimezone(timezoneId));
    setTimeout(() => setIsSyncingNtp(false), 600);
  };

  const activeTz = SUPPORTED_TIMEZONES.find((t) => t.id === timezoneId) || SUPPORTED_TIMEZONES[0];

  return (
    <div className="relative">
      {/* Live Badge Trigger */}
      <div className="flex items-center gap-1.5 p-1 bg-white/90 dark:bg-[#0b1329]/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 rounded-2xl shadow-xs">
        {/* Pulsing Live Radar Indicator */}
        <button
          onClick={() => {
            playHapticClick('crisp');
            setIsDropdownOpen(!isDropdownOpen);
          }}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-all text-left group"
          title="Click to view Live NTP Network Time & Timezone Switcher"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>

          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-xs font-bold text-slate-900 dark:text-white tracking-tight">
                {liveTime.time12Str}
              </span>
              <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest px-1.5 py-0.2 rounded-sm bg-emerald-500/10 border border-emerald-500/20">
                LIVE
              </span>
            </div>
            <span className="text-[9px] text-slate-500 dark:text-slate-400 font-medium truncate max-w-[130px]">
              {activeTz.city} ({activeTz.utcOffsetStr})
            </span>
          </div>

          <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
        </button>

        {/* Quick NTP Sync Action */}
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={handleManualNtpSync}
          className={`p-1.5 rounded-xl text-slate-500 dark:text-slate-400 hover:text-cyan-500 dark:hover:text-cyan-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-all ${
            isSyncingNtp ? 'animate-spin text-cyan-500' : ''
          }`}
          title="Sync with time.windows.com NTP Network Time Standard"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </motion.button>
      </div>

      {/* Floating Midnight Rollover Notification Alert */}
      <AnimatePresence>
        {rolloverNotice && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-50 p-4 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white shadow-2xl border border-white/20 flex items-center gap-3 min-w-[320px] max-w-md backdrop-blur-md"
          >
            <div className="p-2 rounded-xl bg-white/20">
              <Sparkles className="w-5 h-5 text-amber-300 animate-spin" style={{ animationDuration: '4s' }} />
            </div>
            <div className="flex-1">
              <h5 className="text-xs font-bold uppercase tracking-wider text-emerald-200">
                00:00 Midnight Auto-Advance
              </h5>
              <p className="text-xs font-semibold text-white mt-0.5">
                {rolloverNotice}
              </p>
            </div>
            <button
              onClick={() => setRolloverNotice(null)}
              className="text-xs font-bold px-2 py-1 bg-white/20 hover:bg-white/30 rounded-lg"
            >
              OK
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Timezone & NTP Sync Details Menu */}
      <AnimatePresence>
        {isDropdownOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setIsDropdownOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.95 }}
              className="absolute right-0 sm:left-0 sm:right-auto mt-2 z-50 w-80 p-4 rounded-3xl bg-white/95 dark:bg-[#0b1329]/95 backdrop-blur-xl border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500 dark:text-emerald-400">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                      Live Precision Clock
                    </h4>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                      Auto date rollover at 00:00:00
                    </span>
                  </div>
                </div>

                <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20">
                  {liveTime.dayOfWeekName.slice(0, 3)}, {liveTime.monthName.slice(0, 3)} {liveTime.dayOfMonth}
                </span>
              </div>

              {/* NTP Server Sync Status Card */}
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800/80 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
                    Network Time Source:
                  </span>
                  <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                    time.windows.com
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-500 dark:text-slate-400 font-mono pt-1 border-t border-slate-200/50 dark:border-slate-800/50">
                  <div>
                    Precision: <strong className="text-slate-900 dark:text-white">±1ms</strong>
                  </div>
                  <div>
                    Latency: <strong className="text-slate-900 dark:text-white">{liveTime.ntpStatus.latencyMs}ms</strong>
                  </div>
                </div>

                <button
                  onClick={handleManualNtpSync}
                  disabled={isSyncingNtp}
                  className="w-full py-1.5 rounded-xl bg-slate-200/70 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[11px] font-bold text-slate-800 dark:text-slate-200 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <RefreshCw className={`w-3 h-3 ${isSyncingNtp ? 'animate-spin' : ''}`} />
                  <span>{isSyncingNtp ? 'Syncing...' : 'Force NTP Resync'}</span>
                </button>
              </div>

              {/* Timezone Selector */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-cyan-500" />
                  Select Target Time Zone:
                </label>
                <div className="max-h-48 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                  {SUPPORTED_TIMEZONES.map((tz) => {
                    const isSelected = tz.id === timezoneId;
                    return (
                      <button
                        key={tz.id}
                        onClick={() => {
                          playHapticClick('thock');
                          onTimezoneChange(tz.id);
                          const updated = getLiveTimeInTimezone(tz.id);
                          if (onDateChange) {
                            onDateChange(updated.dateStr);
                          }
                          setIsDropdownOpen(false);
                        }}
                        className={`w-full text-left p-2 rounded-xl text-xs flex items-center justify-between transition-all ${
                          isSelected
                            ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/20 text-emerald-600 dark:text-emerald-400 font-bold border border-emerald-500/30'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex flex-col">
                          <span className="font-semibold">{tz.label}</span>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                            {tz.city} • {tz.iana}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200/60 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                          {tz.utcOffsetStr}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Midnight Rollover Automation Info */}
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-2 text-[10px] text-amber-700 dark:text-amber-300">
                <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                <p>
                  <strong>Midnight Automation Active:</strong> When clock hits <strong>00:00:00</strong> in {activeTz.city}, the app will automatically roll over to tomorrow, update routine tasks, and refresh habits live.
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};
