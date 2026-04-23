import { ReactNode } from 'react';

interface StatCardProps {
  label: string;
  value: number | string;
  icon?: ReactNode;
  color?: string;
}

export default function StatCard({ label, value, icon, color = 'text-ink' }: StatCardProps) {
  return (
    <div className="card p-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <p className={`stat-value ${color}`}>{value}</p>
          <p className="stat-label">{label}</p>
        </div>
        {icon && (
          <div className="w-10 h-10 bg-cream-50 border border-cream-200 rounded-xl flex items-center justify-center text-ink-muted">
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
