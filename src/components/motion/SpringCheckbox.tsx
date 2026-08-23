import React from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';

interface SpringCheckboxProps {
  checked: boolean;
  onChange?: () => void;
  color?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  id?: string;
  disabled?: boolean;
}

export const SpringCheckbox: React.FC<SpringCheckboxProps> = ({
  checked,
  onChange,
  color = '#10b981',
  size = 'md',
  className = '',
  id,
  disabled = false,
}) => {
  const sizeClasses = {
    sm: 'w-5 h-5 rounded-md',
    md: 'w-6 h-6 rounded-lg',
    lg: 'w-7 h-7 rounded-xl',
  };

  const iconSizes = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
  };

  return (
    <motion.button
      id={id}
      type="button"
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        if (onChange) onChange();
      }}
      whileHover={!disabled ? { scale: 1.12 } : undefined}
      whileTap={!disabled ? { scale: 0.88 } : undefined}
      transition={{ type: 'spring', stiffness: 500, damping: 25 }}
      style={{
        backgroundColor: checked ? color : 'transparent',
      }}
      className={`relative flex items-center justify-center transition-colors duration-200 select-none ${
        sizeClasses[size]
      } ${
        checked
          ? 'text-white shadow-md shadow-emerald-500/20'
          : 'border border-slate-300 dark:border-slate-600/80 bg-slate-100/60 dark:bg-slate-800/60 hover:border-cyan-400 dark:hover:border-cyan-400'
      } ${className}`}
    >
      <motion.div
        initial={false}
        animate={{
          scale: checked ? 1 : 0,
          opacity: checked ? 1 : 0,
          rotate: checked ? 0 : -30,
        }}
        transition={{ type: 'spring', stiffness: 450, damping: 20 }}
      >
        <Check className={`${iconSizes[size]} stroke-[3] text-white`} />
      </motion.div>
    </motion.button>
  );
};
