'use client';

import { motion } from 'framer-motion';
import { Sparkbars } from './Charts';

export default function StatCard({
  label,
  value,
  icon,
  hint,
  trend,
  series,
  tone = 'green',
  index = 0,
}: {
  label: string;
  value: string;
  icon: string;
  hint?: string;
  trend?: 'up' | 'down' | 'flat';
  series?: Array<{ label: string; value: number }>;
  tone?: 'green' | 'deep' | 'amber' | 'red' | 'blue';
  index?: number;
}) {
  const tones = {
    green: 'from-ccit-green/12 to-transparent text-ccit-green-dark',
    deep: 'from-ccit-deep/12 to-transparent text-ccit-deep',
    amber: 'from-amber-400/15 to-transparent text-amber-700',
    red: 'from-red-500/12 to-transparent text-red-600',
    blue: 'from-sky-500/12 to-transparent text-sky-700',
  };
  const iconTones = {
    green: 'bg-ccit-green/15 text-ccit-green-dark',
    deep: 'bg-ccit-deep/12 text-ccit-deep',
    amber: 'bg-amber-100 text-amber-700',
    red: 'bg-red-100 text-red-600',
    blue: 'bg-sky-100 text-sky-700',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={`relative overflow-hidden rounded-2xl border border-black/5 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-premium`}
    >
      <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${tones[tone]} opacity-60`} />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold text-black/50">{label}</p>
          <p className="mt-1.5 truncate text-2xl font-extrabold text-ccit-deep">{value}</p>
          {hint && <p className="mt-1 text-[10px] font-bold text-black/40">{hint}</p>}
        </div>
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg ${iconTones[tone]}`}>
          {icon}
        </span>
      </div>
      {series && series.length > 1 && (
        <div className="relative mt-3">
          <Sparkbars data={series} height={34} color={tone === 'amber' ? '#F2B33D' : tone === 'red' ? '#EF4444' : '#65B82E'} />
        </div>
      )}
      {trend && (
        <span
          className={`absolute bottom-4 end-4 text-[10px] font-extrabold ${
            trend === 'up' ? 'text-ccit-green-dark' : trend === 'down' ? 'text-red-500' : 'text-black/35'
          }`}
        >
          {trend === 'up' ? '▲' : trend === 'down' ? '▼' : '■'}
        </span>
      )}
    </motion.div>
  );
}
