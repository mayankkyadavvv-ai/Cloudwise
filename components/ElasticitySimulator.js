"use client";

import { useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TARGET_UTILISATION } from "@/lib/config";
import { formatInr } from "@/lib/format";

function SimulatorTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-md dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-1.5 dark:border-slate-700">
        <span className="font-mono font-semibold text-slate-900 dark:text-white">
          {label}
        </span>
        {row.slaBreach ? (
          <span className="rounded bg-rose-100 px-1.5 py-0.5 font-semibold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
            SLA Breach
          </span>
        ) : (
          <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
            Healthy
          </span>
        )}
      </div>
      <dl className="mt-2 space-y-1 text-slate-600 dark:text-slate-300">
        <div className="flex justify-between gap-4">
          <dt>Traffic Load</dt>
          <dd className="font-mono font-semibold">{row.rps} req/s</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt>Instances Needed</dt>
          <dd className="font-mono font-semibold text-sky-600 dark:text-sky-400">
            {row.instancesNeeded}
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt>Running (1h delay)</dt>
          <dd className="font-mono font-semibold text-amber-600 dark:text-amber-400">
            {row.runningInstances} ({row.safeCapacityRps} req/s cap)
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt>Fixed Peak Line</dt>
          <dd className="font-mono font-semibold text-rose-600 dark:text-rose-400">
            {row.fixedPeakInstances}
          </dd>
        </div>
      </dl>
    </div>
  );
}

function BreachDot(props) {
  const { cx, cy, payload } = props;
  if (!payload?.slaBreach || cx == null || cy == null) return null;
  return (
    <circle
      cx={cx}
      cy={cy}
      r={5}
      fill="#e11d48"
      stroke="#ffffff"
      strokeWidth={1.5}
    />
  );
}

export default function ElasticitySimulator({
  elasticitySimulation,
  recommendedServiceModel,
}) {
  const defaultKey =
    recommendedServiceModel === "IaaS" ? "onDemandIaas" : "paas";
  const [selectedKey, setSelectedKey] = useState(defaultKey);

  const sim =
    elasticitySimulation[selectedKey] || elasticitySimulation.onDemandIaas;

  const breachLabel =
    sim.slaBreachHours.length > 0
      ? sim.slaBreachHours
          .map((h) => `${String(h).padStart(2, "0")}:00`)
          .join(", ")
      : "None (0 breaches)";

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            24-Hour Elasticity Simulator
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Simulates {sim.modelLabel} ({sim.capacityRps} req/s,{" "}
            {Math.round(TARGET_UTILISATION * 100)}% cap) with a 1-hour scale-up
            delay.
            {recommendedServiceModel === "SaaS" &&
              " SaaS has unlimited capacity; showing elastic cloud baseline."}
          </p>
        </div>

        <div className="inline-flex w-fit rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950">
          {[
            { key: "onDemandIaas", label: "On-Demand IaaS" },
            { key: "paas", label: "PaaS" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSelectedKey(tab.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                selectedKey === tab.key
                  ? "bg-white text-sky-700 shadow-xs dark:bg-slate-800 dark:text-sky-300"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Over-provisioning Waste
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-600 dark:text-amber-400">
            {sim.overprovisioningWastePercent}%
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Idle capacity if fixed at {sim.fixedPeakInstances} peak instance(s)
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Money Saved by Elastic Scaling
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {formatInr(sim.moneySavedPerMonth)}/mo
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            vs. {formatInr(sim.fixedPeakMonthlyCost)}/mo fixed peak
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total SLA Breach Hours
          </p>
          <p
            className={`mt-1 font-mono text-2xl font-bold ${
              sim.slaBreachCount > 0
                ? "text-rose-600 dark:text-rose-400"
                : "text-emerald-600 dark:text-emerald-400"
            }`}
          >
            {sim.slaBreachCount} hrs
          </p>
          <p className="mt-1 font-mono text-xs text-slate-600 dark:text-slate-300">
            {breachLabel}
          </p>
        </div>
      </div>

      {/* Recharts Line Chart */}
      <div className="h-80 w-full">
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={{ width: 640, height: 320 }}
        >
          <LineChart
            data={sim.hourly}
            margin={{ top: 12, right: 16, left: 0, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
            <XAxis
              dataKey="hourLabel"
              tick={{ fontSize: 11, fill: "#64748b" }}
              interval={2}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11, fill: "#64748b" }}
              width={36}
            />
            <Tooltip content={<SimulatorTooltip />} />
            <Legend wrapperStyle={{ fontSize: "12px" }} />
            <Line
              type="stepAfter"
              dataKey="instancesNeeded"
              name="Instances Needed Each Hour"
              stroke="#0284c7"
              strokeWidth={2.5}
              dot={false}
            />
            <Line
              type="stepAfter"
              dataKey="runningInstances"
              name="Running Instances (1-hr delay)"
              stroke="#f59e0b"
              strokeWidth={2.5}
              dot={<BreachDot />}
            />
            <Line
              type="monotone"
              dataKey="fixedPeakInstances"
              name="Fixed Peak Provisioning"
              stroke="#e11d48"
              strokeWidth={2}
              strokeDasharray="6 4"
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
