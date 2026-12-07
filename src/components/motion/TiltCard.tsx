import React from 'react';
import { motion } from 'motion/react';

interface TiltCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  glowBorder?: boolean;
  glowColor?: 'cyan' | 'emerald' | 'amber' | 'indigo' | 'purple';
  highContrast?: boolean;
  tiltIntensity?: number;
  interactive?: boolean;
}

export const TiltCard: React.FC<TiltCardProps> = ({
  children,
  className = '',
  glowBorder: _glowBorder = false,
  glowColor: _glowColor = 'cyan',
  highContrast = false,
  tiltIntensity: _tiltIntensity = 0,
  interactive = true,
  onClick,
  ...props
}) => {
  return (
    <motion.div
      onClick={onClick}
      style={{
        transform: 'translate3d(0, 0, 0)',
        WebkitTransform: 'translate3d(0, 0, 0)',
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
      }}
      whileHover={interactive ? { y: -1 } : undefined}
      whileTap={onClick && interactive ? { scale: 0.992 } : undefined}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className={`relative rounded-2xl transition-[border-color,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        highContrast
          ? 'bg-white dark:bg-black border border-neutral-900 dark:border-neutral-200'
          : 'bg-[var(--bg-surface)] border border-[var(--border-hairline)]'
      } ${
        interactive
          ? 'hover:border-[var(--border-strong)]'
          : ''
      } ${className}`}
      {...(props as any)}
    >
      <div className="relative w-full h-full">
        {children}
      </div>
    </motion.div>
  );
};
