import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { TrendPoint } from '../../../services/jobService';
import { formatCurrency, centsToDollars } from '../../../utils/currency';
import ChartTooltip from './ChartTooltip';
import { CHART, shortMoney, trendLabel } from './dashboardDisplay';

const TICK = { fill: CHART.axis, fontSize: 12 };
const MARGIN = { top: 8, right: 8, bottom: 0, left: 0 };
const X_AXIS = {
  dataKey: 'key',
  tickFormatter: trendLabel,
  tick: TICK,
  tickLine: false,
  tickMargin: 8,
  minTickGap: 28,
  axisLine: { stroke: CHART.grid },
} as const;
const Y_AXIS = { tick: TICK, tickLine: false, axisLine: false, width: 'auto', tickCount: 4 } as const;

interface TrendProps {
  trend: TrendPoint[];
}

export function RevenueChart({ trend, currencySymbol }: TrendProps & { currencySymbol: string }) {
  const money = (cents: number) => formatCurrency(centsToDollars(cents), currencySymbol);
  return (
    <>
      <div aria-hidden="true" className="h-64">
        <ResponsiveContainer>
          <AreaChart data={trend} margin={MARGIN} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke={CHART.grid} />
            <XAxis {...X_AXIS} />
            <YAxis {...Y_AXIS} tickFormatter={(cents: number) => shortMoney(cents, currencySymbol)} />
            <Tooltip
              cursor={{ stroke: CHART.axis }}
              content={({ active, payload }) => {
                const point = active ? (payload?.[0]?.payload as TrendPoint | undefined) : undefined;
                return point ? (
                  <ChartTooltip
                    title={trendLabel(point.key)}
                    rows={[
                      { label: 'revenue', value: money(point.revenueCents), color: CHART.main },
                      { label: 'completed', value: String(point.completedJobs) },
                    ]}
                  />
                ) : null;
              }}
            />
            <Area
              type="monotone"
              dataKey="revenueCents"
              stroke={CHART.main}
              strokeWidth={2}
              fill={CHART.main}
              fillOpacity={0.1}
              dot={trend.length === 1}
              activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <TrendTable caption="Completed revenue" trend={trend} head={['Revenue']} read={(p) => [money(p.revenueCents)]} />
    </>
  );
}

export function JobsChart({ trend }: TrendProps) {
  const rest = (point: TrendPoint) => point.receivedJobs - point.completedJobs;
  return (
    <>
      <div aria-hidden="true" className="h-54">
        <ResponsiveContainer>
          <BarChart data={trend} margin={MARGIN} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke={CHART.grid} />
            <XAxis {...X_AXIS} />
            <YAxis {...Y_AXIS} allowDecimals={false} />
            <Tooltip
              cursor={{ fill: CHART.grid, opacity: 0.5 }}
              content={({ active, payload }) => {
                const point = active ? (payload?.[0]?.payload as TrendPoint | undefined) : undefined;
                return point ? (
                  <ChartTooltip
                    title={trendLabel(point.key)}
                    rows={[
                      { label: 'completed', value: String(point.completedJobs), color: CHART.main },
                      { label: 'open or cancelled', value: String(rest(point)), color: CHART.context },
                    ]}
                  />
                ) : null;
              }}
            />
            <Bar dataKey="completedJobs" stackId="jobs" fill={CHART.main} maxBarSize={20} isAnimationActive={false} />
            <Bar
              dataKey={rest}
              stackId="jobs"
              fill={CHART.context}
              maxBarSize={20}
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <TrendTable
        caption="Jobs received"
        trend={trend}
        head={['Completed', 'Open or cancelled']}
        read={(p) => [p.completedJobs, rest(p)]}
      />
    </>
  );
}

interface TrendTableProps extends TrendProps {
  caption: string;
  head: string[];
  read: (point: TrendPoint) => (string | number)[];
}

/** The chart's numbers for screen readers. */
function TrendTable({ caption, trend, head, read }: TrendTableProps) {
  return (
    <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Period</th>
            {head.map((name) => (
              <th key={name} scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {trend.map((point) => (
            <tr key={point.key}>
              <th scope="row">{trendLabel(point.key)}</th>
              {read(point).map((value, i) => (
                <td key={head[i]}>{value}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
