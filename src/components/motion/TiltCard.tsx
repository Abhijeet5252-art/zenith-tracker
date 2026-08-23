import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';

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
  glowBorder = false,
  glowColor = 'cyan',
  highContrast = false,
  tiltIntensity = 12,
  interactive = true,
  onClick,
  ...props
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  // Raw mouse coordinates relative to card center (-0.5 to 0.5)
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  // Smooth springs for rotation
  const springConfig = { damping: 20, stiffness: 200, mass: 0.5 };
  const rotateXSpring = useSpring(useTransform(mouseY, [-0.5, 0.5], [tiltIntensity, -tiltIntensity]), springConfig);
  const rotateYSpring = useSpring(useTransform(mouseX, [-0.5, 0.5], [-tiltIntensity, tiltIntensity]), springConfig);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current || !interactive) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handleMouseEnter = () => {
    if (interactive) setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      style={{
        perspective: 1000,
        transformStyle: 'preserve-3d',
        transform: 'translateZ(0)',
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
        rotateX: interactive ? rotateXSpring : 0,
        rotateY: interactive ? rotateYSpring : 0,
      }}
      whileHover={interactive ? { scale: 1.012, y: -2 } : undefined}
      whileTap={onClick && interactive ? { scale: 0.985 } : undefined}
      transition={{ duration: 0.2 }}
      className={`relative group rounded-3xl transition-all duration-200 ${
        interactive
          ? 'hover:border-emerald-500/50 hover:shadow-[0_0_15px_rgba(16,185,129,0.25)] hover:-translate-y-0.5'
          : ''
      } ${
        glowBorder && !highContrast
          ? `p-[1px] bg-gradient-to-br from-white/10 via-cyan-500/20 to-white/5 dark:from-white/10 dark:via-cyan-500/30 dark:to-indigo-500/10`
          : ''
      } ${className}`}
      {...(props as any)}
    >
      {/* Internal Content Card with Hardware Acceleration & Sharp Rendering */}
      <div
        style={{
          transform: 'translateZ(0)',
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
        }}
        className={`relative w-full h-full rounded-3xl overflow-hidden ${
          highContrast
            ? 'bg-white dark:bg-black border border-slate-400 dark:border-slate-700'
            : 'bg-white dark:bg-[#0b1329] border border-slate-200/90 dark:border-slate-800/90 shadow-xl shadow-slate-900/5 dark:shadow-black/50'
        } ${
          isHovered && !highContrast
            ? 'border-emerald-500/50 dark:border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.25)]'
            : ''
        }`}
      >
        {/* Subtle Top-Border Highlight */}
        <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 dark:via-white/20 to-transparent pointer-events-none z-10" />

        <div className="relative z-10 w-full h-full">
          {children}
        </div>
      </div>
    </motion.div>
  );
};
