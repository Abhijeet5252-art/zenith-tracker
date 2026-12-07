import React from 'react';

export const AuroraBackground: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="hidden md:block fixed inset-0 pointer-events-none overflow-hidden z-0 select-none"
    >
      {/* Whisper-quiet editorial atmospheric warmth (desktop only, zero mobile GPU overhead) */}
      <div
        className="absolute -top-56 left-1/4 w-[680px] h-[380px] rounded-full opacity-[0.045] dark:opacity-[0.04]"
        style={{
          background: 'radial-gradient(closest-side, var(--accent-primary), transparent)',
        }}
      />
      <div
        className="absolute top-1/3 right-1/6 w-[520px] h-[360px] rounded-full opacity-[0.035] dark:opacity-[0.03]"
        style={{
          background: 'radial-gradient(closest-side, var(--accent-amber), transparent)',
        }}
      />
    </div>
  );
};
