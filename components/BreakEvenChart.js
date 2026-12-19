"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatInr } from "@/lib/format";

function BreakEvenTooltip({ active, payload, label, cloudLabel }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-md dark:border-slate-700 dark:bg-slate-900">
      <p className="border-b border-slate-200 pb-1 font-mono font-semibold text-slate-900 dark:border-slate-700 dark:text-white">
        Month {row.month} ({label})
      </p>
      <dl className="mt-2 space-y-1">
        <div className="flex justify-between gap-4">
          <dt className="text-amber-600 dark:text-amber-400">On-Premise</dt>
          <dd className="font-mono font-semibold">
            {formatInr(row.onPremCumulative)}
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-sky-600 dark:text-sky-400">{cloudLabel}</dt>
          <dd className="font-mono font-semibold">
            {formatInr(row.cloudCumulative)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export default function BreakEvenChart({ breakEven }) {
  if (!breakEven) return null;

  const {
    monthsCount,
    cheapestCloudLabel,
    cheapestCloudMonthlyCost,
    onPremServers,
    onPremUpfront,
    onPremMonthlyRecurring,
    breakEvenMonth,
    series,
  } = breakEven;

  const breakEvenRow =
    breakEvenMonth !== null
      ? series.find((item) => item.month === breakEvenMonth)
      : null;

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            36-Month Break-Even Analysis
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Cumulative cash outlay over {monthsCount} months: On-Premise (
            {onPremServers} server{onPremServers > 1 ? "s" : ""}) vs.{" "}
            {cheapestCloudLabel}.
          </p>
        </div>

        <span
          className={`inline-flex w-fit items-center rounded-full px-3.5 py-1 text-xs font-semibold ${
            breakEvenMonth !== null
              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
              : "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300"
          }`}
        >
          {breakEvenMonth !== null
            ? `Break-even at Month ${breakEvenMonth}`
            : `Cloud stays cheaper across all ${monthsCount} months`}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            On-Premise Upfront CapEx
          </p>
          <p className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-white">
            {formatInr(onPremUpfront)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            On-Premise Monthly (Upkeep + Egress)
          </p>
          <p className="mt-1 font-mono text-lg font-bold text-amber-600 dark:text-amber-400">
            {formatInr(onPremMonthlyRecurring)}/mo
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Cheapest Cloud ({cheapestCloudLabel})
          </p>
          <p className="mt-1 font-mono text-lg font-bold text-sky-600 dark:text-sky-400">
            {formatInr(cheapestCloudMonthlyCost, {
              maximumFractionDigits: 2,
            })}
            /mo
          </p>
        </div>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={{ width: 640, height: 288 }}
        >
          <LineChart
            data={series}
            margin={{ top: 12, right: 16, left: 8, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
            <XAxis
              dataKey="monthLabel"
              tick={{ fontSize: 11, fill: "#64748b" }}
              interval={5}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "#64748b" }}
              width={64}
              tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
            />
            <Tooltip
              content={<BreakEvenTooltip cloudLabel={cheapestCloudLabel} />}
            />
            <Legend wrapperStyle={{ fontSize: "12px" }} />
            <Line
              type="monotone"
              dataKey="onPremCumulative"
              name="On-Premise Cumulative"
              stroke="#d97706"
              strokeWidth={2.5}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="cloudCumulative"
              name={`${cheapestCloudLabel} Cumulative`}
              stroke="#0284c7"
              strokeWidth={2.5}
              dot={false}
            />
            {breakEvenRow && (
              <ReferenceLine
                x={breakEvenRow.monthLabel}
                stroke="#10b981"
                strokeDasharray="4 4"
              />
            )}
            {breakEvenRow && (
              <ReferenceDot
                x={breakEvenRow.monthLabel}
                y={breakEvenRow.onPremCumulative}
                r={6}
                fill="#10b981"
                stroke="#ffffff"
                strokeWidth={2}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
