import React from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  accent?: 'navy' | 'gold' | 'rose' | 'emerald';
}

const ACCENT_MAP = {
  navy: 'bg-blue-50 text-[#1E3A8A] ring-blue-100',
  gold: 'bg-amber-50 text-amber-600 ring-amber-100',
  rose: 'bg-rose-50 text-[#E11D48] ring-rose-100',
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
};

export function StatCard({ title, value, subtitle, icon, accent = 'navy' }: StatCardProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
          <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">{value}</p>
          {subtitle && <p className="mt-1 text-xs font-medium text-slate-500">{subtitle}</p>}
        </div>
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ring-1 ${ACCENT_MAP[accent]}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}
