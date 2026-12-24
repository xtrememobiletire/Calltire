import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  subtitleColor?: string;
  icon?: LucideIcon;
  iconBg?: string;
  iconColor?: string;
  isLoading?: boolean;
}

export default function StatCard({
  title,
  value,
  subtitle,
  subtitleColor = 'text-slate-500',
  icon: Icon,
  iconBg = 'bg-red-50',
  iconColor = 'text-red-600',
  isLoading = false,
}: StatCardProps) {
  return (
    <div className="card-surface @container p-4 sm:p-5 bg-white rounded-xl border border-slate-200 shadow-2xs">
      <div className="flex items-center gap-3.5">
        {Icon && (
          <div className={`p-3 rounded-xl shrink-0 @max-[13rem]:hidden ${iconBg} ${iconColor}`}>
            <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-slate-500 leading-tight">
            {title}
          </p>
          {isLoading ? (
            <div className="h-7 w-24 bg-slate-100 animate-pulse rounded mt-1" />
          ) : (
            <h3 className="text-xl @[18rem]:text-2xl font-bold text-slate-900 mt-0.5 tracking-tight tabular-nums whitespace-nowrap">
              {value}
            </h3>
          )}
          {subtitle && (
            <p className={`text-xs font-medium mt-0.5 ${subtitleColor}`}>
              {subtitle}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
