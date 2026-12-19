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

export default function WorkloadAdvisor({ initialResult }) {
  const [presetId, setPresetId] = useState(DEFAULT_PRESET.id);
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
    DEFAULT_PRESET.payload.trafficCurve.map(String)
  );

  const [result, setResult] = useState(initialResult);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState([]);

  async function runEstimate(payload) {
    setLoading(true);
    setErrors([]);

    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrors(data.details || [data.error || "Request failed."]);
        return;
      }
      setResult(data);
    } catch {
      setErrors(["Could not reach /api/estimate."]);
    } finally {
      setLoading(false);
    }
  }

  function applyPreset(preset) {
    const p = preset.payload;
    setPresetId(preset.id);
    setUsers(String(p.users));
    setStorageGB(String(p.storageGB));
    setDataOutGB(String(p.dataOutGB));
    setVmSize(p.vmSize);
    setNeedsOsControl(p.needsOsControl);
    setDataOnCampus(p.dataOnCampus);
    setTrafficCurve(p.trafficCurve.map(String));
    runEstimate(p);
  }

  function handleSubmit(e) {
    e.preventDefault();
    runEstimate({
      users: users.trim() === "" ? Number.NaN : Number(users),
      storageGB: storageGB.trim() === "" ? Number.NaN : Number(storageGB),
      dataOutGB: dataOutGB.trim() === "" ? Number.NaN : Number(dataOutGB),
      vmSize,
      needsOsControl,
      dataOnCampus,
      trafficCurve: trafficCurve.map((v) =>
        v.trim() === "" ? Number.NaN : Number(v)
      ),
    });
  }

  const previewCurve = trafficCurve.map((v) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  });
  const maxRps = Math.max(1, ...previewCurve);

  const { recommendation, costComparison, elasticity } = result;

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800">
          <div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
              Workload Sizing &amp; Cost Estimator
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Pick a preset or enter your own 24-hour load and constraints.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Presets:
            </span>
            {WORKLOAD_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  presetId === preset.id
                    ? "border-sky-600 bg-sky-600 text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                }`}
              >
                {preset.name}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="input-users"
                className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300"
              >
                Active Users
              </label>
              <input
                id="input-users"
                type="number"
                min="1"
                step="1"
                required
                value={users}
                onChange={(e) => {
                  setPresetId("custom");
                  setUsers(e.target.value);
                }}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <p className="mt-1 text-xs text-slate-500">
                SaaS: ₹{ABES_CLOUD_RATE_CARD.saas.monthlyRatePerUserInr}/user/mo
              </p>
            </div>

            <div>
              <label
                htmlFor="input-storage"
                className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300"
              >
                Storage (GB)
              </label>
              <input
                id="input-storage"
                type="number"
                min="0"
                step="any"
                required
                value={storageGB}
                onChange={(e) => {
                  setPresetId("custom");
                  setStorageGB(e.target.value);
                }}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <p className="mt-1 text-xs text-slate-500">
                ₹{ABES_CLOUD_RATE_CARD.addons.storagePerGbMonthInr}/GB-month
              </p>
            </div>

            <div>
              <label
                htmlFor="input-data-out"
                className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300"
              >
                Data Transfer Out (GB)
              </label>
              <input
                id="input-data-out"
                type="number"
                min="0"
                step="any"
                required
                value={dataOutGB}
                onChange={(e) => {
                  setPresetId("custom");
                  setDataOutGB(e.target.value);
                }}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <p className="mt-1 text-xs text-slate-500">
                ₹{ABES_CLOUD_RATE_CARD.addons.dataTransferOutPerGbInr}/GB egress
              </p>
            </div>

            <div>
              <label
                htmlFor="input-vm-size"
                className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300"
              >
                IaaS VM Size
              </label>
              <select
                id="input-vm-size"
                value={vmSize}
                onChange={(e) => {
                  setPresetId("custom");
                  setVmSize(e.target.value);
                }}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {VM_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-slate-500">
                Auto selects cheapest tier
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
              <div>
                <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                  OS-level control needed
                </span>
                <span className="text-xs text-slate-600 dark:text-slate-400">
                  Needs root access or custom OS dependencies
                </span>
              </div>
              <input
                type="checkbox"
                checked={needsOsControl}
                onChange={(e) => {
                  setPresetId("custom");
                  setNeedsOsControl(e.target.checked);
                }}
                className="h-5 w-5 accent-sky-600"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
              <div>
                <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                  Data must stay on campus
                </span>
                <span className="text-xs text-slate-600 dark:text-slate-400">
                  Restricts sensitive storage to Private or Hybrid
                </span>
              </div>
              <input
                type="checkbox"
                checked={dataOnCampus}
                onChange={(e) => {
                  setPresetId("custom");
                  setDataOnCampus(e.target.checked);
                }}
                className="h-5 w-5 accent-sky-600"
              />
            </label>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                24-Hour Traffic Curve (req/s per hour)
              </h3>
              <span className="font-mono text-xs text-slate-600 dark:text-slate-300">
                Peak: {Math.max(...previewCurve)} req/s
              </span>
            </div>

            <div className="flex h-14 items-end gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 dark:border-slate-800 dark:bg-slate-900">
              {previewCurve.map((val, hour) => (
                <div
                  key={hour}
                  title={`${String(hour).padStart(2, "0")}h: ${val} req/s`}
                  className="flex-1 rounded-t bg-sky-500 dark:bg-sky-400"
                  style={{ height: `${Math.max(8, Math.round((val / maxRps) * 100))}%` }}
                />
              ))}
            </div>

            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12">
              {trafficCurve.map((val, hour) => (
                <div key={hour}>
                  <label
                    htmlFor={`hour-${hour}`}
                    className="block font-mono text-[11px] text-slate-500 dark:text-slate-400"
                  >
                    {String(hour).padStart(2, "0")}h
                  </label>
                  <input
                    id={`hour-${hour}`}
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={val}
                    onChange={(e) => {
                      setPresetId("custom");
                      setTrafficCurve((prev) =>
                        prev.map((item, idx) =>
                          idx === hour ? e.target.value : item
                        )
                      );
                    }}
                    className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              ))}
            </div>
          </div>

          {errors.length > 0 && (
            <div
              role="alert"
              className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200"
            >
              <p className="font-semibold">Fix these inputs:</p>
              <ul className="mt-1 list-disc pl-5 text-xs">
                {errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              {loading ? "Calculating..." : "Analyze Workload & Recommend"}
            </button>
          </div>
        </form>
      </section>

      {/* Results */}
      <section aria-live="polite" className="space-y-6">
        <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-6 dark:border-sky-500/30 dark:bg-sky-950/20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                Recommendation
              </span>
              <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                {recommendation.serviceModel} on {recommendation.deploymentModel}{" "}
                Cloud
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {recommendation.triggeredRules.map((ruleId) => (
                <Link
                  key={ruleId}
                  href="/how-we-decide"
                  className="rounded-full border border-sky-300 bg-white px-3 py-1 font-mono text-xs font-semibold text-sky-700 dark:border-sky-500/40 dark:bg-slate-900 dark:text-sky-300"
                >
                  Rule {ruleId}
                </Link>
              ))}
            </div>
          </div>

          <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm text-slate-700 dark:text-slate-200">
            {recommendation.reasons.map((reason, i) => (
              <li key={i}>{reason}</li>
            ))}
          </ul>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <span className="text-xs text-slate-500">Peak / Avg RPS</span>
            <p className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-white">
              {elasticity.peakRps} / {elasticity.avgRps}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <span className="text-xs text-slate-500">Burstiness</span>
            <p className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-white">
              {elasticity.peakToAvgRatio}x ({elasticity.pattern})
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <span className="text-xs text-slate-500">Scale-Up Events</span>
            <p className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-white">
              {elasticity.scaleUpTransitions}/day ({elasticity.scaleUpDelayHours}h lag)
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <span className="text-xs text-slate-500">Idle Hours Saved</span>
            <p className="mt-1 font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">
              {elasticity.idleCapacitySavedPercent}%
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <span className="text-xs text-slate-500">IaaS VM Tier</span>
            <p className="mt-1 font-mono text-lg font-bold capitalize text-sky-600 dark:text-sky-400">
              {costComparison.selectedVmSize} ({costComparison.requestedVmSize})
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              30-Day Monthly Cost Comparison (INR ₹)
            </h3>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
              Lowest: {costComparison.cheapestModel.label} (
              {formatInr(costComparison.cheapestModel.totalMonthlyCost, {
                maximumFractionDigits: 2,
              })}
              )
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                  <th className="px-5 py-3">Model</th>
                  <th className="px-4 py-3 text-right">Compute</th>
                  <th className="px-4 py-3 text-right">Storage</th>
                  <th className="px-4 py-3 text-right">Transfer</th>
                  <th className="px-5 py-3 text-right">Total Monthly</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {costComparison.comparisons.map((row) => {
                  const isCheapest = row.key === costComparison.cheapestModel.key;
                  const isRec =
                    row.category.toLowerCase() ===
                    recommendation.serviceModel.toLowerCase();

                  return (
                    <tr
                      key={row.key}
                      className={
                        isCheapest ? "bg-emerald-50/40 dark:bg-emerald-950/20" : ""
                      }
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {row.label}
                          </span>
                          {isRec && (
                            <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
                              Recommended
                            </span>
                          )}
                          {isCheapest && (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                              Lowest Cost
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {row.unitSummary} · {row.notes}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                        {formatInr(row.computeCost, { maximumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                        {formatInr(row.storageCost, { maximumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                        {formatInr(row.transferCost, { maximumFractionDigits: 2 })}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono font-bold tabular-nums text-slate-900 dark:text-white">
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
