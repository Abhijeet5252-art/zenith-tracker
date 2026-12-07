import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Clock, 
  Globe, 
  Radio, 
  Sparkles, 
  CheckCircle2, 
  RefreshCw, 
  ChevronDown,
  AlertCircle
} from 'lucide-react';
import { 
  LiveTimeState, 
  SUPPORTED_TIMEZONES, 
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
  onDateChange,
}) => {
  const [liveTime, setLiveTime] = useState<LiveTimeState>(() => getLiveTimeInTimezone(timezoneId));
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isSyncingNtp, setIsSyncingNtp] = useState(false);
  const [rolloverNotice, setRolloverNotice] = useState<string | null>(null);
  const [lastRolledOverDate, setLastRolledOverDate] = useState<string>('');

  useEffect(() => {
    syncNetworkTime().then(() => {
      setLiveTime(getLiveTimeInTimezone(timezoneId));
    });
  }, [timezoneId]);

  useEffect(() => {
    let lastDateObserved = liveTime.dateStr;

    const interval = setInterval(() => {
      const updated = getLiveTimeInTimezone(timezoneId);
      setLiveTime(updated);

      if (updated.dateStr !== lastDateObserved) {
        lastDateObserved = updated.dateStr;

        if (lastRolledOverDate !== updated.dateStr) {
          setLastRolledOverDate(updated.dateStr);
          
          if (onMidnightRollover) {
            onMidnightRollover(updated.dateStr, updated.monthStr);
          }
          if (onDateChange) {
            onDateChange(updated.dateStr);
          }

          setRolloverNotice(`Midnight 00:00 Reached: Auto-advanced date to ${updated.dayOfWeekName}, ${updated.dateStr}`);
          setTimeout(() => setRolloverNotice(null), 8000);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [timezoneId, lastRolledOverDate, onMidnightRollover, onDateChange, liveTime.dateStr]);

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
      <div className="flex items-center gap-1 p-1 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl">
        <button
          onClick={() => {
            playHapticClick('crisp');
            setIsDropdownOpen(!isDropdownOpen);
          }}
          className="flex items-center gap-2 px-2.5 py-1 rounded-lg hover:bg-[var(--bg-inset)] transition-colors duration-200 text-left"
          title="Click to view Live NTP Network Time & Timezone Switcher"
        >
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--accent-primary)]"></span>
          </span>

          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold tabular-nums text-[var(--text-primary)] whitespace-nowrap">
              {liveTime.time12Str}
            </span>
            <span className="text-[11px] text-[var(--text-muted)] whitespace-nowrap hidden sm:inline">
              {activeTz.city}
            </span>
          </div>

          <ChevronDown className={`w-3.5 h-3.5 text-[var(--text-muted)] transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />
        </button>

        <button
          onClick={handleManualNtpSync}
          className={`p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-inset)] transition-colors duration-200 ${
            isSyncingNtp ? 'animate-spin text-[var(--accent-primary)]' : ''
          }`}
          title="Sync with NTP Network Time Standard"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Floating Midnight Rollover Notification Alert */}
      <AnimatePresence>
        {rolloverNotice && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-50 p-4 rounded-2xl bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xl border border-[var(--border-strong)] flex items-center gap-3 min-w-[320px] max-w-md"
          >
            <div className="p-2 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="flex-1">
              <h5 className="text-xs font-semibold text-[var(--accent-primary)]">
                Midnight Auto-Advance
              </h5>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {rolloverNotice}
              </p>
            </div>
            <button
              onClick={() => setRolloverNotice(null)}
              className="text-xs font-semibold px-2.5 py-1 bg-[var(--bg-inset)] hover:border-[var(--border-strong)] rounded-lg border border-[var(--border-hairline)]"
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
              initial={{ opacity: 0, y: 6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.97 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="absolute right-0 sm:left-0 sm:right-auto mt-2 z-50 w-80 p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-xl space-y-4"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-[var(--text-primary)]">
                      Live Precision Clock
                    </h4>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      Auto date rollover at 00:00:00
                    </span>
                  </div>
                </div>

                <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                  {liveTime.dayOfWeekName.slice(0, 3)}, {liveTime.monthName.slice(0, 3)} {liveTime.dayOfMonth}
                </span>
              </div>

              {/* NTP Server Sync Status Card */}
              <div className="p-3.5 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    Network Source
                  </span>
                  <span className="text-[11px] font-mono text-[var(--accent-primary)] flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    time.windows.com
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] text-[var(--text-muted)] font-mono tabular-nums pt-2 border-t border-[var(--border-hairline)]">
                  <div>
                    Precision: <strong className="text-[var(--text-primary)]">±1ms</strong>
                  </div>
                  <div>
                    Latency: <strong className="text-[var(--text-primary)]">{liveTime.ntpStatus.latencyMs}ms</strong>
                  </div>
                </div>

                <button
                  onClick={handleManualNtpSync}
                  disabled={isSyncingNtp}
                  className="w-full py-1.5 rounded-lg bg-[var(--bg-surface)] hover:border-[var(--border-strong)] border border-[var(--border-hairline)] text-[11px] font-semibold text-[var(--text-primary)] flex items-center justify-center gap-1.5 transition-colors"
                >
                  <RefreshCw className={`w-3 h-3 ${isSyncingNtp ? 'animate-spin' : ''}`} />
                  <span>{isSyncingNtp ? 'Syncing...' : 'Force NTP Resync'}</span>
                </button>
              </div>

              {/* Timezone Selector */}
              <div className="space-y-2">
                <label className="text-[11px] font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  Target Time Zone
                </label>
                <div className="max-h-48 overflow-y-auto space-y-1 pr-1">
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
                        className={`w-full text-left p-2.5 rounded-xl text-xs flex items-center justify-between transition-colors ${
                          isSelected
                            ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-semibold border border-[var(--accent-primary)]/30'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-inset)]'
                        }`}
                      >
                        <div className="flex flex-col">
                          <span className="font-medium">{tz.label}</span>
                          <span className="text-[10px] text-[var(--text-muted)] font-mono">
                            {tz.city} · {tz.iana}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono tabular-nums text-[var(--text-muted)]">
                          {tz.utcOffsetStr}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Midnight Rollover Info */}
              <div className="p-3 rounded-xl bg-[var(--accent-amber-soft)] border border-[var(--accent-amber)]/25 flex items-start gap-2 text-[11px] text-[var(--text-secondary)]">
                <AlertCircle className="w-3.5 h-3.5 text-[var(--accent-amber)] shrink-0 mt-0.5" />
                <p>
                  When the clock reaches 00:00:00 in {activeTz.city}, Zenith automatically rolls over to the new day.
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};
