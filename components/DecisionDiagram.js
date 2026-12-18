"use client";

import { useState } from "react";
import {
  ABES_CLOUD_RATE_CARD,
  SCALE_UP_DELAY_HOURS,
  TARGET_UTILISATION,
} from "@/lib/config";
import {
  formatInr,
  formatPercent,
  getEffectiveRps,
  getOnPremMonthlyCostBreakdown,
} from "@/lib/format";

const TIER_OPTIONS = [
  {
    id: "small",
    label: ABES_CLOUD_RATE_CARD.iaas.small.name,
    ratedRps: ABES_CLOUD_RATE_CARD.iaas.small.capacityRps,
    note: `${ABES_CLOUD_RATE_CARD.iaas.small.vcpu} vCPU · ${ABES_CLOUD_RATE_CARD.iaas.small.ramGb} GB RAM`,
  },
  {
    id: "medium",
    label: ABES_CLOUD_RATE_CARD.iaas.medium.name,
    ratedRps: ABES_CLOUD_RATE_CARD.iaas.medium.capacityRps,
    note: `${ABES_CLOUD_RATE_CARD.iaas.medium.vcpu} vCPU · ${ABES_CLOUD_RATE_CARD.iaas.medium.ramGb} GB RAM`,
  },
  {
    id: "large",
    label: ABES_CLOUD_RATE_CARD.iaas.large.name,
    ratedRps: ABES_CLOUD_RATE_CARD.iaas.large.capacityRps,
    note: `${ABES_CLOUD_RATE_CARD.iaas.large.vcpu} vCPU · ${ABES_CLOUD_RATE_CARD.iaas.large.ramGb} GB RAM`,
  },
  {
    id: "paas",
    label: ABES_CLOUD_RATE_CARD.paas.name,
    ratedRps: ABES_CLOUD_RATE_CARD.paas.capacityRps,
    note: `Scales ${ABES_CLOUD_RATE_CARD.paas.scaleStepInstances} instance at a time`,
  },
  {
    id: "onprem",
    label: ABES_CLOUD_RATE_CARD.onPremise.name,
    ratedRps: ABES_CLOUD_RATE_CARD.onPremise.capacityRps,
    note: `Fixed ${ABES_CLOUD_RATE_CARD.onPremise.vcpu} vCPU hardware (= VM Large)`,
  },
];

/**
 * Interactive diagram explaining how TARGET_UTILISATION and CapEx amortization work.
 */
export default function DecisionDiagram() {
  const [selectedId, setSelectedId] = useState("medium");
  const active =
    TIER_OPTIONS.find((item) => item.id === selectedId) || TIER_OPTIONS[1];

  const safeRps = getEffectiveRps(active.ratedRps);
  const bufferRps = active.ratedRps - safeRps;
  const targetPct = Math.round(TARGET_UTILISATION * 100);
  const bufferPct = 100 - targetPct;

  const { onPremise } = ABES_CLOUD_RATE_CARD;
  const onPremCost = getOnPremMonthlyCostBreakdown();
  const capexSharePct = Math.round(
    (onPremCost.amortizedHardwareInr / onPremCost.totalMonthlyInr) * 100
  );
  const upkeepSharePct = 100 - capexSharePct;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Headroom & Scale-Up Buffer Visualizer */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7 dark:border-slate-800 dark:bg-slate-900/75">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Visual Headroom &amp; {SCALE_UP_DELAY_HOURS}h Scale-Lag Buffer
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Select a compute node to inspect its {formatPercent(TARGET_UTILISATION)} safe ceiling vs. burst reserve.
            </p>
          </div>
          <span className="rounded-lg bg-sky-50 px-2.5 py-1 font-mono text-xs font-semibold text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
            {active.ratedRps} req/s total
          </span>
        </div>

        {/* Interactive Node Selector */}
        <div
          role="tablist"
          aria-label="Select compute tier to visualize capacity headroom"
          className="mt-4 flex flex-wrap gap-1.5"
        >
          {TIER_OPTIONS.map((option) => {
            const isSelected = option.id === active.id;
            return (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedId(option.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  isSelected
                    ? "bg-sky-600 text-white shadow-xs dark:bg-sky-500 dark:text-slate-950"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {/* Stacked Capacity Meter */}
        <div className="mt-6 space-y-3">
          <div className="relative flex h-11 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-950">
            <div
              className="flex items-center justify-center bg-gradient-to-r from-sky-600 to-indigo-600 px-2 text-xs font-semibold text-white transition-all duration-300"
              style={{ width: `${targetPct}%` }}
            >
              <span className="truncate">
                Safe Load: {safeRps} req/s ({targetPct}%)
              </span>
            </div>
            <div
              className="flex items-center justify-center bg-amber-100 px-2 text-xs font-semibold text-amber-900 transition-all duration-300 dark:bg-amber-500/25 dark:text-amber-200"
              style={{ width: `${bufferPct}%` }}
            >
              <span className="truncate">
                +{bufferRps} req/s ({bufferPct}%)
              </span>
            </div>
          </div>

          <div className="grid gap-3 pt-1 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                Steady-State Limit
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-white">
                {safeRps} req/s
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                {active.note}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                Spike Absorption Buffer
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-white">
                {bufferRps} req/s
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                Protects latency during the {SCALE_UP_DELAY_HOURS}-hour scale-up window.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* On-Premise Amortization Breakdown */}
      <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5 dark:border-slate-800 dark:bg-slate-900/75">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              On-Premise Amortization Split
            </h3>
            <span className="rounded-lg bg-amber-50 px-2.5 py-1 font-mono text-xs font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
              {onPremise.amortizationMonths} mo
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Converts {formatInr(onPremise.oneTimeHardwareCostInr)} hardware CapEx + monthly power &amp; upkeep into an apples-to-apples monthly baseline.
          </p>

          {/* Stacked Bar */}
          <div className="mt-5 flex h-9 w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
            <div
              className="flex items-center justify-center bg-amber-500 px-2 text-xs font-semibold text-white"
              style={{ width: `${capexSharePct}%` }}
            >
              CapEx ({capexSharePct}%)
            </div>
            <div
              className="flex items-center justify-center bg-slate-700 px-2 text-xs font-semibold text-white dark:bg-slate-600"
              style={{ width: `${upkeepSharePct}%` }}
            >
              Upkeep ({upkeepSharePct}%)
            </div>
          </div>
        </div>

        <dl className="mt-5 space-y-2.5 border-t border-slate-200 pt-4 text-sm dark:border-slate-800">
          <div className="flex items-center justify-between">
            <dt className="text-slate-600 dark:text-slate-400">
              Amortized Hardware ({formatInr(onPremise.oneTimeHardwareCostInr)} ÷ {onPremise.amortizationMonths})
            </dt>
            <dd className="font-mono font-medium text-slate-900 dark:text-slate-100">
              {formatInr(onPremCost.amortizedHardwareInr, {
                maximumFractionDigits: 2,
              })}
              /mo
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-slate-600 dark:text-slate-400">
              Monthly Power &amp; Upkeep
            </dt>
            <dd className="font-mono font-medium text-slate-900 dark:text-slate-100">
              {formatInr(onPremCost.upkeepInr)}/mo
            </dd>
          </div>
          <div className="flex items-center justify-between border-t border-slate-200 pt-2.5 dark:border-slate-800">
            <dt className="font-semibold text-slate-900 dark:text-white">
              Equivalent Monthly Cost
            </dt>
            <dd className="font-mono text-base font-bold text-amber-700 dark:text-amber-300">
              {formatInr(onPremCost.totalMonthlyInr, {
                maximumFractionDigits: 2,
              })}
              /mo
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
