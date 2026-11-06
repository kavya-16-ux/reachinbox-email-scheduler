import React from 'react';

interface StatsCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  description: string;
  colorClass: string;
}

export default function StatsCard({ title, value, icon, description, colorClass }: StatsCardProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex items-start justify-between">
      <div>
        <p className="text-xs font-semibold uppercase text-slate-500 tracking-wider">{title}</p>
        <p className="text-3xl font-extrabold text-slate-900 mt-2">{value}</p>
        <p className="text-xs text-slate-400 mt-1">{description}</p>
      </div>
      <div className={`p-3 rounded-lg ${colorClass}`}>
        {icon}
      </div>
    </div>
  );
}