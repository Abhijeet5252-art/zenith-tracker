import React, { useEffect, useState } from 'react';
import { useSpring, useTransform, motion } from 'motion/react';

interface AnimatedCounterProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  duration?: number;
}

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  className = '',
}) => {
  // Use motion spring for organic rolling effect
  const spring = useSpring(0, {
    mass: 0.6,
    stiffness: 80,
    damping: 18,
  });

  const [displayValue, setDisplayValue] = useState(
    decimals > 0 ? (0).toFixed(decimals) : '0'
  );

  useEffect(() => {
    spring.set(value);
  }, [value, spring]);

  useEffect(() => {
    const unsubscribe = spring.on('change', (latest) => {
      if (decimals > 0) {
        setDisplayValue(latest.toFixed(decimals));
      } else {
        setDisplayValue(Math.round(latest).toString());
      }
    });
    return () => unsubscribe();
  }, [spring, decimals]);

  return (
    <motion.span
      className={`inline-block tabular-nums ${className}`}
      key={`${prefix}-${suffix}`}
      initial={{ opacity: 0.8, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2 }}
    >
      {prefix}
      {displayValue}
      {suffix}
    </motion.span>
  );
};
