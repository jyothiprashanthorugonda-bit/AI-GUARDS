import React from 'react';

interface RadialGaugeProps {
  value: number;
  size?: number;
  strokeWidth?: number;
  variant?: 'cool' | 'warm' | 'status';
  centerLabel?: React.ReactNode;
  subLabel?: string;
}

export function RadialGauge({
  value,
  size = 128,
  strokeWidth = 9,
  variant = 'cool',
  centerLabel,
  subLabel,
}: RadialGaugeProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const gradId = `radial-grad-${variant}-${size}`;
  const glowId = `radial-glow-${variant}-${size}`;

  const stops =
    variant === 'warm'
      ? [
          { offset: '0%', color: '#fbbf24' },
          { offset: '55%', color: '#f97316' },
          { offset: '100%', color: '#c2410c' },
        ]
      : variant === 'status'
        ? [
            { offset: '0%', color: '#38bdf8' },
            { offset: '100%', color: '#2563eb' },
          ]
        : [
            { offset: '0%', color: '#38bdf8' },
            { offset: '55%', color: '#3b82f6' },
            { offset: '100%', color: '#8b5cf6' },
          ];

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            {stops.map((s) => (
              <stop key={s.offset} offset={s.offset} stopColor={s.color} />
            ))}
          </linearGradient>
          <filter id={glowId} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          className="stroke-slate-300/60 dark:stroke-slate-800/80"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          filter={`url(#${glowId})`}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      {(centerLabel !== undefined || subLabel) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
          {centerLabel !== undefined && (
            <div className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums leading-none">
              {centerLabel}
            </div>
          )}
          {subLabel && (
            <div className="mt-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-tight">
              {subLabel}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
