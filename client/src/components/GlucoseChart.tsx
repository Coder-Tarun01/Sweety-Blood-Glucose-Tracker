import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { LineChart as LineChartIcon } from 'lucide-react';
import { formatChartDate, formatDisplayDate } from '../lib/dates';
import type { DailySeriesPoint } from '../types/api';

interface GlucoseChartProps {
  data: DailySeriesPoint[];
  title: string;
  subtitle?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: DailySeriesPoint }>;
}

function ChartTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg">
      <p className="font-semibold text-slate-900">
        {formatDisplayDate(point.date)}
      </p>
      <div className="mt-1.5 space-y-1 tabular-nums text-slate-600">
        <p className="flex items-center justify-between gap-4">
          <span>Daily average:</span>
          <span className="font-semibold text-teal-700">
            {point.average.toFixed(1)} mg/dL
          </span>
        </p>
        <p className="flex items-center justify-between gap-4">
          <span>Highest / Lowest:</span>
          <span className="font-medium text-slate-800">
            {point.highest} / {point.lowest} mg/dL
          </span>
        </p>
        <p className="flex items-center justify-between gap-4">
          <span>Readings:</span>
          <span className="font-medium text-slate-800">{point.count}</span>
        </p>
      </div>
    </div>
  );
}

export function GlucoseChart({ data, title, subtitle }: GlucoseChartProps) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-card">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
          )}
        </div>
        {data.length > 0 && (
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-teal-600" />
              Daily avg (mg/dL)
            </span>
          </div>
        )}
      </div>

      {data.length === 0 ? (
        <div className="flex h-60 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center">
          <LineChartIcon className="h-8 w-8 text-slate-300" aria-hidden="true" />
          <p className="mt-2 text-sm font-medium text-slate-700">
            No trend data for this period
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Add glucose readings within this date range to visualize daily averages.
          </p>
        </div>
      ) : (
        <div className="h-72 w-full" aria-label={`${title} line chart`}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              margin={{ top: 10, right: 18, left: 0, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={formatChartDate}
                tick={{ fill: '#64748b', fontSize: 12 }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
                minTickGap={24}
              />
              <YAxis
                tick={{ fill: '#64748b', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={52}
                domain={['dataMin - 15', 'dataMax + 15']}
                label={{
                  value: 'mg/dL',
                  angle: -90,
                  position: 'insideLeft',
                  style: { fill: '#64748b', fontSize: 11, textAnchor: 'middle' },
                }}
              />
              <Tooltip content={<ChartTooltip />} />
              <Line
                type="monotone"
                dataKey="average"
                name="Daily average"
                stroke="#0d9488"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: '#0d9488', strokeWidth: 2, stroke: '#ffffff' }}
                activeDot={{ r: 6, fill: '#0f766e', strokeWidth: 2, stroke: '#ccfbf1' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
