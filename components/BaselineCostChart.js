"use client";

import { useState } from "react";
import {
  ABES_CLOUD_RATE_CARD,
  HOURS_PER_MONTH,
  TARGET_UTILISATION,
} from "@/lib/config";
import {
  formatInr,
  formatPercent,
  getEffectiveRps,
  getFullMonthHourlyCostInr,
  getOnPremMonthlyCostBreakdown,
  getReservedHourlyRateInr,
  getReservedMonthlyCostInr,
} from "@/lib/format";

const METRIC_MODES = [
  { id: "monthly", label: `${HOURS_PER_MONTH}h Monthly Cost (₹)` },
  { id: "hourly", label: "Effective Hourly (₹/hr)" },
  { id: "capacity", label: `Safe Throughput (${formatPercent(TARGET_UTILISATION)})` },
];

/**
 * Data-driven horizontal bar visualization comparing ABES Cloud compute options.
 */
export default function BaselineCostChart() {
  const [mode, setMode] = useState("monthly");
  const { iaas, paas, onPremise } = ABES_CLOUD_RATE_CARD;
  const onPremBreakdown = getOnPremMonthlyCostBreakdown();

  const rows = [
    {
      name: "Reserved IaaS Small",
      category: "Reserved",
      barClass: "from-emerald-500 to-teal-500",
      badgeClass:
        "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
      monthlyInr: getReservedMonthlyCostInr(iaas.small.hourlyRateInr),
      hourlyInr: getReservedHourlyRateInr(iaas.small.hourlyRateInr),
      safeRps: getEffectiveRps(iaas.small.capacityRps),
      ratedRps: iaas.small.capacityRps,
    },
    {
      name: iaas.small.name,
      category: "On-Demand",
      barClass: "from-sky-500 to-blue-600",
      badgeClass:
        "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
      monthlyInr: getFullMonthHourlyCostInr(iaas.small.hourlyRateInr),
      hourlyInr: iaas.small.hourlyRateInr,
      safeRps: getEffectiveRps(iaas.small.capacityRps),
      ratedRps: iaas.small.capacityRps,
    },
    {
      name: "Reserved IaaS Medium",
      category: "Reserved",
      barClass: "from-emerald-500 to-teal-500",
      badgeClass:
        "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
      monthlyInr: getReservedMonthlyCostInr(iaas.medium.hourlyRateInr),
      hourlyInr: getReservedHourlyRateInr(iaas.medium.hourlyRateInr),
      safeRps: getEffectiveRps(iaas.medium.capacityRps),
      ratedRps: iaas.medium.capacityRps,
    },
    {
      name: paas.name,
      category: "PaaS",
      barClass: "from-indigo-500 to-violet-600",
      badgeClass:
        "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
      monthlyInr: getFullMonthHourlyCostInr(paas.hourlyRateInr),
      hourlyInr: paas.hourlyRateInr,
      safeRps: getEffectiveRps(paas.capacityRps),
      ratedRps: paas.capacityRps,
    },
    {
      name: iaas.medium.name,
      category: "On-Demand",
      barClass: "from-sky-500 to-blue-600",
      badgeClass:
        "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
      monthlyInr: getFullMonthHourlyCostInr(iaas.medium.hourlyRateInr),
      hourlyInr: iaas.medium.hourlyRateInr,
      safeRps: getEffectiveRps(iaas.medium.capacityRps),
      ratedRps: iaas.medium.capacityRps,
    },
    {
      name: "Reserved IaaS Large",
      category: "Reserved",
      barClass: "from-emerald-500 to-teal-500",
      badgeClass:
        "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
      monthlyInr: getReservedMonthlyCostInr(iaas.large.hourlyRateInr),
      hourlyInr: getReservedHourlyRateInr(iaas.large.hourlyRateInr),
      safeRps: getEffectiveRps(iaas.large.capacityRps),
      ratedRps: iaas.large.capacityRps,
    },
    {
      name: onPremise.name,
      category: "On-Premise",
      barClass: "from-amber-500 to-orange-500",
      badgeClass:
        "bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
      monthlyInr: onPremBreakdown.totalMonthlyInr,
      hourlyInr: Number((onPremBreakdown.totalMonthlyInr / HOURS_PER_MONTH).toFixed(2)),
      safeRps: getEffectiveRps(onPremise.capacityRps),
      ratedRps: onPremise.capacityRps,
    },
    {
      name: iaas.large.name,
      category: "On-Demand",
      barClass: "from-sky-500 to-blue-600",
      badgeClass:
        "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
      monthlyInr: getFullMonthHourlyCostInr(iaas.large.hourlyRateInr),
      hourlyInr: iaas.large.hourlyRateInr,
      safeRps: getEffectiveRps(iaas.large.capacityRps),
      ratedRps: iaas.large.capacityRps,
    },
  ];

  const getValue = (row) => {
    if (mode === "hourly") return row.hourlyInr;
    if (mode === "capacity") return row.safeRps;
    return row.monthlyInr;
  };

  const maxValue = Math.max(...rows.map(getValue));

  const formatMetricValue = (row) => {
    if (mode === "hourly") {
      return `${formatInr(row.hourlyInr, { maximumFractionDigits: 2 })}/hr`;
    }
    if (mode === "capacity") {
      return `${row.safeRps} req/s (${row.ratedRps} max)`;
    }
    return `${formatInr(row.monthlyInr, { maximumFractionDigits: 2 })}/mo`;
  };

  return (
    <section
      aria-labelledby="visual-chart-heading"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900/75"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2
            id="visual-chart-heading"
            className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white"
          >
            Visual Baseline Comparison
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Single-node cost and safe capacity across compute tiers (SaaS bills per user seat at{" "}
            {formatInr(ABES_CLOUD_RATE_CARD.saas.monthlyRatePerUserInr)}/user/mo).
          </p>
        </div>

        {/* Metric Switcher */}
        <div
          role="tablist"
          aria-label="Chart metric view"
          className="inline-flex w-fit shrink-0 flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-950"
        >
          {METRIC_MODES.map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMode(item.id)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                  active
                    ? "bg-white text-sky-700 shadow-xs dark:bg-slate-800 dark:text-sky-300"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Horizontal Bar Rows */}
      <div className="mt-6 space-y-3.5">
        {rows.map((row) => {
          const val = getValue(row);
          const pct = Math.max(4, Math.round((val / maxValue) * 100));

          return (
            <div
              key={row.name}
              className="grid items-center gap-2 sm:grid-cols-12 sm:gap-4"
            >
              <div className="flex items-center justify-between gap-2 sm:col-span-4">
                <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {row.name}
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${row.badgeClass}`}
                >
                  {row.category}
                </span>
              </div>

              <div className="sm:col-span-5">
                <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r transition-all duration-300 ${row.barClass}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              <div className="text-right font-mono text-xs font-semibold tabular-nums text-slate-800 sm:col-span-3 dark:text-slate-200">
                {formatMetricValue(row)}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
