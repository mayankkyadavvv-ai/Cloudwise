"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ABES_CLOUD_RATE_CARD, IAAS_VM_TIERS } from "@/lib/config";
import { DEFAULT_PRESET, WORKLOAD_PRESETS } from "@/lib/presets";
import ResultsView from "./ResultsView";
import Spinner from "./Spinner";

const VM_OPTIONS = [
  { value: "auto", label: "Auto (Best Fit)" },
  ...Object.values(IAAS_VM_TIERS).map((tier) => ({
    value: tier.id,
    label: `${tier.name} (${tier.vcpu} vCPU, ${tier.ramGb} GB — ₹${tier.hourlyRateInr}/hr)`,
  })),
];

export default function WorkloadAdvisor({ initialResult }) {
  const router = useRouter();

  const [presetId, setPresetId] = useState(DEFAULT_PRESET.id);
  const [scenarioName, setScenarioName] = useState(DEFAULT_PRESET.name);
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
  const [sharedGovernance, setSharedGovernance] = useState(
    Boolean(DEFAULT_PRESET.payload.sharedGovernance)
  );
  const [trafficCurve, setTrafficCurve] = useState(
    DEFAULT_PRESET.payload.trafficCurve.map(String)
  );

  const [result, setResult] = useState(initialResult);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState([]);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  function buildPayload() {
    return {
      users: users.trim() === "" ? Number.NaN : Number(users),
      storageGB: storageGB.trim() === "" ? Number.NaN : Number(storageGB),
      dataOutGB: dataOutGB.trim() === "" ? Number.NaN : Number(dataOutGB),
      vmSize,
      needsOsControl,
      dataOnCampus,
      sharedGovernance,
      trafficCurve: trafficCurve.map((v) =>
        v.trim() === "" ? Number.NaN : Number(v)
      ),
    };
  }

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
      setErrors(["Could not reach /api/estimate. Check your server connection."]);
    } finally {
      setLoading(false);
    }
  }

  function applyPreset(preset) {
    const p = preset.payload;
    setPresetId(preset.id);
    setScenarioName(preset.name);
    setUsers(String(p.users));
    setStorageGB(String(p.storageGB));
    setDataOutGB(String(p.dataOutGB));
    setVmSize(p.vmSize);
    setNeedsOsControl(p.needsOsControl);
    setDataOnCampus(p.dataOnCampus);
    setSharedGovernance(Boolean(p.sharedGovernance));
    setTrafficCurve(p.trafficCurve.map(String));
    setSaveError("");
    runEstimate(p);
  }

  function handleSubmit(e) {
    e.preventDefault();
    runEstimate(buildPayload());
  }

  async function handleSaveAndShare() {
    const trimmedName = scenarioName.trim();
    if (!trimmedName) {
      setSaveError("Please enter a scenario name before saving.");
      return;
    }

    setSaving(true);
    setSaveError("");

    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          workload: buildPayload(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setSaveError(
          data.details?.[0] || data.error || "Failed to save scenario."
        );
        return;
      }

      const shareUrl = `${window.location.origin}/scenario/${data.id}`;
      try {
        await navigator.clipboard?.writeText(shareUrl);
      } catch {
        // Ignore clipboard errors when permissions are restricted
      }

      router.push(`/scenario/${data.id}?saved=1`);
    } catch {
      setSaveError("Network error while saving scenario to database.");
    } finally {
      setSaving(false);
    }
  }

  const previewCurve = trafficCurve.map((v) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  });
  const maxRps = Math.max(1, ...previewCurve);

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

          <div className="grid gap-4 sm:grid-cols-3">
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

            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
              <div>
                <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                  Shared multi-org governance
                </span>
                <span className="text-xs text-slate-600 dark:text-slate-400">
                  Partner institutions share Community cloud rules
                </span>
              </div>
              <input
                type="checkbox"
                checked={sharedGovernance}
                onChange={(e) => {
                  setPresetId("custom");
                  setSharedGovernance(e.target.checked);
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
                  style={{
                    height: `${Math.max(8, Math.round((val / maxRps) * 100))}%`,
                  }}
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
              className="flex items-start justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200"
            >
              <div>
                <p className="font-semibold">Fix these inputs:</p>
                <ul className="mt-1 list-disc pl-5 text-xs">
                  {errors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => setErrors([])}
                aria-label="Dismiss error"
                className="text-xs font-bold opacity-70 hover:opacity-100"
              >
                ×
              </button>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              {loading && <Spinner />}
              {loading ? "Calculating..." : "Analyze Workload & Recommend"}
            </button>
          </div>
        </form>
      </section>

      {/* Save & Share Bar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex-1">
            <label
              htmlFor="scenario-name"
              className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300"
            >
              Scenario Name
            </label>
            <input
              id="scenario-name"
              type="text"
              maxLength={120}
              value={scenarioName}
              onChange={(e) => setScenarioName(e.target.value)}
              placeholder="e.g. College ERP Peak Load"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <button
            type="button"
            onClick={handleSaveAndShare}
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
          >
            {saving && <Spinner />}
            {saving ? "Saving..." : "Save & Share Scenario"}
          </button>
        </div>

        {saveError && (
          <div
            role="alert"
            className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300"
          >
            <span>{saveError}</span>
            <button
              type="button"
              onClick={() => setSaveError("")}
              aria-label="Dismiss save error"
              className="font-bold opacity-70 hover:opacity-100"
            >
              ×
            </button>
          </div>
        )}
      </section>

      {/* Results + Elasticity Simulator + Bonus Charts */}
      <section aria-live="polite">
        <ResultsView
          result={result}
          workload={result.input}
          scenarioName={scenarioName || "CloudWise Estimate"}
        />
      </section>
    </div>
  );
}
