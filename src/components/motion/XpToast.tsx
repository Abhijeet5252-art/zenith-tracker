import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Zap, Flame, Award } from 'lucide-react';

export interface XpNotification {
  id: string;
  amount: number;
  reason: string;
}

interface XpToastProps {
  notifications: XpNotification[];
}

export const XpToast: React.FC<XpToastProps> = ({ notifications = [] }) => {
  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none">
      <AnimatePresence>
        {notifications.map((notif) => (
          <motion.div
            key={notif.id}
            initial={{ opacity: 0, y: 20, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.8 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-slate-900/95 via-indigo-950/95 to-slate-900/95 text-white border border-cyan-500/40 shadow-xl shadow-cyan-500/20 backdrop-blur-md"
          >
            <div className="p-1.5 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-400/30">
              <Sparkles className="w-4 h-4 text-cyan-400 animate-spin" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black font-mono text-amber-400">
                  +{notif.amount} XP
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                  Discipline Boost
                </span>
              </div>
              <p className="text-[11px] text-slate-300 font-medium truncate max-w-[200px]">
                {notif.reason}
              </p>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
