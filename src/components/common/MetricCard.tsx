import React from 'react';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  iconColor?: string;
  iconBg?: string;
  trend?: {
    value: string;
    isPositive?: boolean;
  };
  onClick?: () => void;
  badge?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  iconColor = 'text-amber-400',
  iconBg = 'bg-amber-500/10',
  trend,
  onClick,
  badge,
}) => {
  return (
    <div
      onClick={onClick}
      className={`p-5 rounded-2xl bg-slate-900 border border-slate-800 transition-all duration-200 ${
        onClick ? 'cursor-pointer hover:border-slate-700 hover:shadow-lg hover:shadow-black/40' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-400">{title}</span>
            {badge && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                {badge}
              </span>
            )}
          </div>
          <div className="text-2xl font-extrabold text-slate-100 tracking-tight">{value}</div>
        </div>

        <div className={`p-3 rounded-xl ${iconBg} ${iconColor} shrink-0 border border-white/5`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>

      {(subtitle || trend) && (
        <div className="mt-3.5 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
          {subtitle && <span className="text-slate-400 truncate">{subtitle}</span>}
          {trend && (
            <span
              className={`font-semibold shrink-0 ${trend.isPositive ? 'text-emerald-400' : 'text-rose-400'}`}
              dir="ltr"
            >
              {trend.value}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
