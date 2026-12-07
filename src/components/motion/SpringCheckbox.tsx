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
  color,
  size = 'md',
  className = '',
  id,
  disabled = false,
}) => {
  const sizeClasses = {
    sm: 'w-5 h-5 rounded-md',
    md: 'w-5 h-5 rounded-md',
    lg: 'w-6 h-6 rounded-lg',
  };

  const iconSizes = {
    sm: 'w-3 h-3',
    md: 'w-3.5 h-3.5',
    lg: 'w-4 h-4',
  };

  const fillColor = color || 'var(--accent-primary)';
  const checkTextColor = color ? '#fcfbf8' : 'var(--accent-primary-fg)';

  return (
    <motion.button
      id={id}
      type="button"
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        if (onChange) onChange();
      }}
      whileTap={!disabled ? { scale: 0.94 } : undefined}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      style={{
        backgroundColor: checked ? fillColor : 'transparent',
        color: checked ? checkTextColor : undefined,
      }}
      className={`relative flex items-center justify-center transition-colors duration-200 select-none shrink-0 ${
        sizeClasses[size]
      } ${
        checked
          ? 'border border-transparent'
          : 'border border-[var(--border-strong)] bg-transparent hover:border-[var(--accent-primary)]'
      } ${className}`}
    >
      <motion.div
        initial={false}
        animate={{
          scale: checked ? 1 : 0.6,
          opacity: checked ? 1 : 0,
        }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      >
        <Check className={`${iconSizes[size]} stroke-[2.75]`} />
      </motion.div>
    </motion.button>
  );
};
