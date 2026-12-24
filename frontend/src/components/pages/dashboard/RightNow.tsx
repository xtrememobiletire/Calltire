import type { JobRow } from '../../jobs/jobDisplay';
import type { DashboardStats } from '../../../services/jobService';
import ChartPanel from './ChartPanel';
import { CHART, countStages } from './dashboardDisplay';

interface RightNowProps {
  jobs: JobRow[];
  total: number;
  message?: string;
  stats?: DashboardStats;
}

/** Where every open job stands at this moment, whatever period is chosen above. */
export default function RightNow({ jobs, total, message, stats }: RightNowProps) {
  const counts = countStages(jobs);
  const stages = [
    { label: 'Waiting for a driver', value: counts.waiting, color: CHART.waiting },
    { label: 'Assigned', value: counts.assigned, color: CHART.assigned },
    { label: 'In progress', value: counts.inProgress, color: CHART.inProgress },
  ];
  const busy = stats?.busyDriverIds.length ?? 0;

  return (
    <ChartPanel title="Right now" message={message}>
      <div className="flex h-full flex-col justify-between gap-5">
        <div>
          <p className="flex items-baseline gap-2">
            <span className="text-5xl font-semibold leading-none tracking-tight text-slate-900">{total}</span>
            <span className="text-[13px] text-slate-600">open job{total === 1 ? '' : 's'}</span>
            {counts.late > 0 && <span className="ml-auto text-[13px] font-semibold text-red-700">{counts.late} late</span>}
          </p>
          <div aria-hidden="true" className="mt-4 flex h-2 gap-0.5 overflow-hidden rounded-full bg-slate-100">
            {stages.map(
              ({ label, value, color }) => value > 0 && <div key={label} style={{ flexGrow: value, backgroundColor: color }} />
            )}
          </div>
          <dl className="mt-4 space-y-2 text-[13px] leading-5">
            {stages.map(({ label, value, color }) => (
              <div key={label} className="flex items-center gap-2">
                <dt className="flex flex-1 items-center gap-2 text-slate-600">
                  <span aria-hidden="true" className="size-2.5 rounded-[3px]" style={{ backgroundColor: color }} />
                  {label}
                </dt>
                <dd className="font-semibold tabular-nums text-slate-900">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {stats && (
          <div className="border-t border-slate-200 pt-4">
            <p className="flex justify-between text-[13px] leading-5 text-slate-600">
              Own drivers on a job
              <span className="font-semibold tabular-nums text-slate-900">
                {busy} of {stats.driversTotal}
              </span>
            </p>
            <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-blue-100">
              <div
                className="h-full rounded-full bg-blue-600"
                style={{ width: `${stats.driversTotal ? Math.min(100, (busy / stats.driversTotal) * 100) : 0}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </ChartPanel>
  );
}
