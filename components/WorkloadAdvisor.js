"use client";

import { useState } from "react";
import Link from "next/link";
import { ABES_CLOUD_RATE_CARD, IAAS_VM_TIERS } from "@/lib/config";
import { formatInr } from "@/lib/format";
import { DEFAULT_PRESET, WORKLOAD_PRESETS } from "@/lib/presets";

const VM_OPTIONS = [
  { value: "auto", label: "Auto (Best Fit)" },
  ...Object.values(IAAS_VM_TIERS).map((tier) => ({
    value: tier.id,
    label: `${tier.name} (${tier.vcpu} vCPU, ${tier.ramGb} GB — ₹${tier.hourlyRateInr}/hr)`,
  })),
];

function formatHourLabel(hour) {
  return `${String(hour).padStart(2, "0")}h`;
}

export default function WorkloadAdvisor({ initialResult }) {
  const [activePresetId, setActivePresetId] = useState(DEFAULT_PRESET.id);
  const [users, setUsers] = useState(String(DEFAULT_PRESET.payload.users));
  const [storageGB, setStorageGB] = useState(
    String(DEFAULT_PRESET.payload.storageGB)
  );
  const [dataOutGB, setDataOutGB] = useState(
    String(DEFAULT_PRESET.payload.dataOutGB)
  );
  const [vmSize, setVmSize] = useState(DEFAULT_PRESET.payload.vmSize);
  const [needsOsControl, setNeedsOsControl] = useState(
    DEFAULT_PRESET.payload.needsOsControl
  );
  const [dataOnCampus, setDataOnCampus] = useState(
    DEFAULT_PRESET.payload.dataOnCampus
  );
  const [trafficCurve, setTrafficCurve] = useState(
    DEFAULT_PRESET.payload.trafficCurve.map((v) => String(v))
  );

  const [result, setResult] = useState(initialResult);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState([]);

  async function runEstimate(payload) {
    setIsLoading(true);
    setErrors([]);

    try {
      const response = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        const list =
          Array.isArray(data.details) && data.details.length > 0
            ? data.details
            : [data.error || "Unable to calculate workload estimate."];
        setErrors(list);
        return;
      }

      setResult(data);
    } catch {
      setErrors(["Network error while contacting /api/estimate."]);
    } finally {
      setIsLoading(false);
    }
  }

  function handleApplyPreset(preset) {
    const p = preset.payload;
    setActivePresetId(preset.id);
    setUsers(String(p.users));
    setStorageGB(String(p.storageGB));
    setDataOutGB(String(p.dataOutGB));
    setVmSize(p.vmSize);
    setNeedsOsControl(p.needsOsControl);
    setDataOnCampus(p.dataOnCampus);
    setTrafficCurve(p.trafficCurve.map((v) => String(v)));
    runEstimate(p);
  }

  function handleHourChange(hourIndex, rawValue) {
    setActivePresetId("custom");
    setTrafficCurve((prev) =>
      prev.map((val, idx) => (idx === hourIndex ? rawValue : val))
    );
  }

  function handleSubmit(event) {
    event.preventDefault();

    const parsedUsers = Number(users);
    const parsedStorage = Number(storageGB);
    const parsedDataOut = Number(dataOutGB);
    const parsedCurve = trafficCurve.map((val) =>
      val.trim() === "" ? Number.NaN : Number(val)
    );

    runEstimate({
      users: users.trim() === "" ? Number.NaN : parsedUsers,
      storageGB: storageGB.trim() === "" ? Number.NaN : parsedStorage,
      dataOutGB: dataOutGB.trim() === "" ? Number.NaN : parsedDataOut,
      vmSize,
      needsOsControl,
      dataOnCampus,
      trafficCurve: parsedCurve,
    });
  }

  const numericPreviewCurve = trafficCurve.map((val) => {
    const n = Number(val);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  });
  const previewMaxRps = Math.max(1, ...numericPreviewCurve);

  const { recommendation, costComparison, elasticity } = result;
  const recommendedServiceLower = recommendation.serviceModel.toLowerCase();

  return (
    <div className="space-y-8">
      {/* Workload Input Form */}
      <section
        aria-labelledby="workload-form-heading"
        className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900/75"
      >
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800">
          <div>
            <h2
              id="workload-form-heading"
              className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl dark:text-white"
            >
              Workload Sizing &amp; Cost Estimator
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Load a preset or customize your 24-hour request curve and
              constraints to run{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs dark:bg-slate-800">
                POST /api/estimate
              </code>
              .
            </p>
          </div>

          {/* Preset Selector Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Presets:
            </span>
            {WORKLOAD_PRESETS.map((preset) => {
              const selected = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleApplyPreset(preset)}
                  className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    selected
                      ? "border-sky-600 bg-sky-600 text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
                  }`}
                >
                  {preset.name}
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* Core Numeric & Selector Inputs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="input-users"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
              >
                Active Users
              </label>
              <input
                id="input-users"
                type="number"
                min="1"
                step="1"
                value={users}
                onChange={(e) => {
                  setActivePresetId("custom");
                  setUsers(e.target.value);
                }}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium tabular-nums text-slate-900 shadow-xs focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                required
              />
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                SaaS billed at ₹{ABES_CLOUD_RATE_CARD.saas.monthlyRatePerUserInr}/user/mo
              </p>
            </div>

            <div>
              <label
                htmlFor="input-storage"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
              >
                Storage (GB)
              </label>
              <input
                id="input-storage"
                type="number"
                min="0"
                step="any"
                value={storageGB}
                onChange={(e) => {
                  setActivePresetId("custom");
                  setStorageGB(e.target.value);
                }}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium tabular-nums text-slate-900 shadow-xs focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                required
              />
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                ₹{ABES_CLOUD_RATE_CARD.addons.storagePerGbMonthInr}/GB-month
              </p>
            </div>

            <div>
              <label
                htmlFor="input-data-out"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
              >
                Data Transfer Out (GB)
              </label>
              <input
                id="input-data-out"
                type="number"
                min="0"
                step="any"
                value={dataOutGB}
                onChange={(e) => {
                  setActivePresetId("custom");
                  setDataOutGB(e.target.value);
                }}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium tabular-nums text-slate-900 shadow-xs focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                required
              />
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                ₹{ABES_CLOUD_RATE_CARD.addons.dataTransferOutPerGbInr}/GB egress
              </p>
            </div>

            <div>
              <label
                htmlFor="input-vm-size"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
              >
                IaaS VM Size
              </label>
              <select
                id="input-vm-size"
                value={vmSize}
                onChange={(e) => {
                  setActivePresetId("custom");
                  setVmSize(e.target.value);
                }}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 shadow-xs focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {VM_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Auto picks lowest-cost VM tier
              </p>
            </div>
          </div>

          {/* Architectural Constraint Toggles */}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-slate-700">
              <div>
                <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                  OS-level control needed
                </span>
                <span className="mt-0.5 block text-xs text-slate-600 dark:text-slate-400">
                  Requires root access, custom kernels, or system binaries
                </span>
              </div>
              <input
                type="checkbox"
                checked={needsOsControl}
                onChange={(e) => {
                  setActivePresetId("custom");
                  setNeedsOsControl(e.target.checked);
                }}
                className="h-5 w-5 rounded border-slate-300 accent-sky-600"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-slate-700">
              <div>
                <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                  Data must stay on campus
                </span>
                <span className="mt-0.5 block text-xs text-slate-600 dark:text-slate-400">
                  Enforces Private or Hybrid data residency governance
                </span>
              </div>
              <input
                type="checkbox"
                checked={dataOnCampus}
                onChange={(e) => {
                  setActivePresetId("custom");
                  setDataOnCampus(e.target.checked);
                }}
                className="h-5 w-5 rounded border-slate-300 accent-sky-600"
              />
            </label>
          </div>

          {/* 24-Hour Traffic Curve */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  24-Hour Traffic Curve (requests/sec per hour)
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Repeated over 30 days ({costComparison.hoursPerMonth} hours)
                  with {Math.round(costComparison.targetUtilisation * 100)}%
                  target utilisation headroom.
                </p>
              </div>
              <span className="font-mono text-xs text-slate-600 dark:text-slate-300">
                Peak preview: {Math.max(...numericPreviewCurve)} req/s
              </span>
            </div>

            {/* Live visual bar sparkline */}
            <div
              aria-hidden="true"
              className="flex h-16 items-end gap-1 rounded-xl border border-slate-200/80 bg-white px-2.5 py-2 dark:border-slate-800 dark:bg-slate-900/70"
            >
              {numericPreviewCurve.map((val, idx) => {
                const heightPct = Math.max(
                  6,
                  Math.round((val / previewMaxRps) * 100)
                );
                return (
                  <div
                    key={idx}
                    title={`${formatHourLabel(idx)}: ${val} req/s`}
                    className="flex-1 rounded-t bg-sky-500/80 transition-all dark:bg-sky-400/80"
                    style={{ height: `${heightPct}%` }}
                  />
                );
              })}
            </div>

            {/* 24 hourly numeric inputs */}
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12">
              {trafficCurve.map((val, hour) => (
                <div key={hour}>
                  <label
                    htmlFor={`traffic-hour-${hour}`}
                    className="block font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400"
                  >
                    {formatHourLabel(hour)}
                  </label>
                  <input
                    id={`traffic-hour-${hour}`}
                    type="number"
                    min="0"
                    step="any"
                    value={val}
                    onChange={(e) => handleHourChange(hour, e.target.value)}
                    className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    required
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Validation Errors */}
          {errors.length > 0 && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200"
            >
              <p className="font-semibold">Please fix the following inputs:</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs">
                {errors.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Submit Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              All rates and thresholds are sourced from{" "}
              <code className="font-mono">lib/config.js</code>.
            </p>
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center justify-center rounded-xl bg-sky-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              {isLoading ? "Calculating..." : "Analyze Workload & Recommend"}
            </button>
          </div>
        </form>
      </section>

      {/* Results Section */}
      <section aria-live="polite" className="space-y-6">
        {/* Recommendation Banner */}
        <div className="rounded-3xl border border-sky-200 bg-gradient-to-br from-sky-50/90 via-white to-indigo-50/70 p-6 shadow-sm sm:p-8 dark:border-sky-500/30 dark:from-sky-950/40 dark:via-slate-900 dark:to-indigo-950/30">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                CloudWise Recommendation
              </span>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {recommendation.serviceModel} on{" "}
                {recommendation.deploymentModel} Cloud
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {recommendation.triggeredRules.map((ruleId) => (
                <Link
                  key={ruleId}
                  href="/how-we-decide"
                  className="rounded-full border border-sky-300 bg-white px-3 py-1 font-mono text-xs font-semibold text-sky-700 transition-colors hover:bg-sky-50 dark:border-sky-500/40 dark:bg-slate-900 dark:text-sky-300"
                >
                  Rule {ruleId}
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200/90 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-950/70">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Recommended Service Model
              </span>
              <p className="mt-1 text-2xl font-bold text-sky-700 dark:text-sky-300">
                {recommendation.serviceModel}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/90 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-950/70">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Recommended Deployment Model
              </span>
              <p className="mt-1 text-2xl font-bold text-indigo-700 dark:text-indigo-300">
                {recommendation.deploymentModel}
              </p>
            </div>
          </div>

          <div className="mt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Why this fits your workload
            </h3>
            <ul className="mt-2.5 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {recommendation.reasons.map((reason, idx) => (
                <li key={idx}>{reason}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Elasticity Metrics Strip */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Peak / Avg RPS
            </span>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
              {elasticity.peakRps} / {elasticity.avgRps}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Burstiness (Peak:Avg)
            </span>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
              {elasticity.peakToAvgRatio}x ({elasticity.pattern})
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Scale-Up Transitions
            </span>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
              {elasticity.scaleUpTransitions} / day ({elasticity.scaleUpDelayHours}h lag)
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Idle Capacity Saved
            </span>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {elasticity.idleCapacitySavedPercent}%
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Best-Fit IaaS Tier
            </span>
            <p className="mt-1 font-mono text-lg font-bold capitalize text-sky-600 dark:text-sky-400">
              {costComparison.selectedVmSize} (
              {costComparison.requestedVmSize === "auto" ? "auto" : "manual"})
            </p>
          </div>
        </div>

        {/* Monthly Cost Comparison Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900/70">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                30-Day Monthly Cost Comparison (INR ₹)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Compute, Storage, and Data Transfer Out summed across{" "}
                {costComparison.hoursPerMonth} hours.
              </p>
            </div>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
              Lowest Total: {costComparison.cheapestModel.label} (
              {formatInr(costComparison.cheapestModel.totalMonthlyCost, {
                maximumFractionDigits: 2,
              })}
              )
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-400">
                  <th className="px-5 py-3.5">Model &amp; Sizing</th>
                  <th className="px-4 py-3.5 text-right">Compute</th>
                  <th className="px-4 py-3.5 text-right">Storage</th>
                  <th className="px-4 py-3.5 text-right">Transfer</th>
                  <th className="px-5 py-3.5 text-right">Total Monthly</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
                {costComparison.comparisons.map((row) => {
                  const isCheapest =
                    row.key === costComparison.cheapestModel.key;
                  const matchesRecommendedCategory =
                    row.category.toLowerCase() === recommendedServiceLower;

                  return (
                    <tr
                      key={row.key}
                      className={`transition-colors ${
                        isCheapest
                          ? "bg-emerald-50/50 dark:bg-emerald-950/20"
                          : "hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      }`}
                    >
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {row.label}
                          </span>
                          {matchesRecommendedCategory && (
                            <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
                              Recommended Model
                            </span>
                          )}
                          {isCheapest && (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                              Lowest Cost
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {row.unitSummary} · {row.notes}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                        {formatInr(row.computeCost, {
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="px-4 py-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {formatInr(row.storageCost, {
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="px-4 py-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {formatInr(row.transferCost, {
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="px-5 py-4 text-right font-mono text-base font-bold tabular-nums text-slate-900 dark:text-white">
                        {formatInr(row.totalMonthlyCost, {
                          maximumFractionDigits: 2,
                        })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
