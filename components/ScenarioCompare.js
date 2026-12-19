"use client";

import { useState } from "react";
import Link from "next/link";
import { formatInr } from "@/lib/format";
import Spinner from "./Spinner";

function getActiveSim(scenario) {
  const simMap = scenario?.result?.costComparison?.elasticitySimulation;
  if (!simMap) return null;
  const key =
    scenario.result.recommendation.serviceModel === "IaaS"
      ? "onDemandIaas"
      : "paas";
  return simMap[key] || simMap.onDemandIaas;
}

function formatDelta(valA, valB) {
  const diff = Math.round((valB - valA) * 100) / 100;
  if (diff === 0) return "₹0";
  const sign = diff > 0 ? "+" : "-";
  return `${sign}${formatInr(Math.abs(diff), {
    maximumFractionDigits: 2,
  })}`;
}

export default function ScenarioCompare({
  initialScenarios,
  dbConfigured,
  dbError,
}) {
  const [scenarios, setScenarios] = useState(initialScenarios);
  const [idA, setIdA] = useState(initialScenarios[0]?.id || "");
  const [idB, setIdB] = useState(
    initialScenarios[1]?.id || initialScenarios[0]?.id || ""
  );
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState("");

  async function refreshList() {
    setRefreshing(true);
    setRefreshError("");
    try {
      const res = await fetch("/api/scenarios");
      const data = await res.json();
      if (!res.ok) {
        setRefreshError(data.error || "Failed to load saved scenarios.");
        return;
      }
      if (Array.isArray(data.scenarios)) {
        setScenarios(data.scenarios);
        if (!idA && data.scenarios[0]) setIdA(data.scenarios[0].id);
        if (!idB && (data.scenarios[1] || data.scenarios[0])) {
          setIdB((data.scenarios[1] || data.scenarios[0]).id);
        }
      }
    } catch {
      setRefreshError("Network error while refreshing scenarios.");
    } finally {
      setRefreshing(false);
    }
  }

  if (!dbConfigured) {
    return (
      <section
        role="alert"
        className="rounded-2xl border border-amber-300 bg-amber-50 p-6 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-200"
      >
        <h2 className="text-lg font-semibold">
          Connect Postgres to Compare Saved Scenarios
        </h2>
        <p className="mt-1 text-sm">
          {dbError ||
            "Set DATABASE_URL in .env.local (Neon or Supabase) and save scenarios from the Home page."}
        </p>
      </section>
    );
  }

  if (scenarios.length === 0) {
    return (
      <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          No Saved Scenarios Yet
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Save two scenarios using &ldquo;Save &amp; Share Scenario&rdquo; on
          the Home page to compare them side-by-side here.
        </p>
        <Link
          href="/"
          className="mt-4 inline-block rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950"
        >
          Create First Scenario
        </Link>
      </section>
    );
  }

  const scenarioA = scenarios.find((s) => s.id === idA) || scenarios[0];
  const scenarioB =
    scenarios.find((s) => s.id === idB) || scenarios[1] || scenarios[0];

  const simA = getActiveSim(scenarioA);
  const simB = getActiveSim(scenarioB);

  const inputRows = [
    {
      label: "Active Users",
      a: scenarioA.workload.users.toLocaleString("en-IN"),
      b: scenarioB.workload.users.toLocaleString("en-IN"),
    },
    {
      label: "Storage",
      a: `${scenarioA.workload.storageGB} GB`,
      b: `${scenarioB.workload.storageGB} GB`,
    },
    {
      label: "Data Transfer Out",
      a: `${scenarioA.workload.dataOutGB} GB`,
      b: `${scenarioB.workload.dataOutGB} GB`,
    },
    {
      label: "IaaS VM Size",
      a: `${scenarioA.workload.vmSize} (picked: ${scenarioA.result.costComparison.selectedVmSize})`,
      b: `${scenarioB.workload.vmSize} (picked: ${scenarioB.result.costComparison.selectedVmSize})`,
    },
    {
      label: "OS-Level Control",
      a: scenarioA.workload.needsOsControl ? "Required" : "No",
      b: scenarioB.workload.needsOsControl ? "Required" : "No",
    },
    {
      label: "Data On Campus",
      a: scenarioA.workload.dataOnCampus ? "Yes" : "No",
      b: scenarioB.workload.dataOnCampus ? "Yes" : "No",
    },
  ];

  const elasticityRows = [
    {
      label: "Peak / Avg RPS",
      a: `${scenarioA.result.elasticity.peakRps} / ${scenarioA.result.elasticity.avgRps}`,
      b: `${scenarioB.result.elasticity.peakRps} / ${scenarioB.result.elasticity.avgRps}`,
    },
    {
      label: "Burstiness (Peak:Avg)",
      a: `${scenarioA.result.elasticity.peakToAvgRatio}x (${scenarioA.result.elasticity.pattern})`,
      b: `${scenarioB.result.elasticity.peakToAvgRatio}x (${scenarioB.result.elasticity.pattern})`,
    },
    {
      label: "Over-provisioning Waste",
      a: simA ? `${simA.overprovisioningWastePercent}%` : "—",
      b: simB ? `${simB.overprovisioningWastePercent}%` : "—",
    },
    {
      label: "Elastic Savings / Month",
      a: simA ? formatInr(simA.moneySavedPerMonth) : "—",
      b: simB ? formatInr(simB.moneySavedPerMonth) : "—",
    },
    {
      label: "SLA Breach Hours (1h lag)",
      a: simA
        ? `${simA.slaBreachCount} hrs${
            simA.slaBreachHours.length
              ? ` (${simA.slaBreachHours.map((h) => `${h}h`).join(", ")})`
              : ""
          }`
        : "—",
      b: simB
        ? `${simB.slaBreachCount} hrs${
            simB.slaBreachHours.length
              ? ` (${simB.slaBreachHours.map((h) => `${h}h`).join(", ")})`
              : ""
          }`
        : "—",
    },
  ];

  return (
    <section className="space-y-6">
      {scenarios.length === 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900 dark:border-sky-500/30 dark:bg-sky-950/30 dark:text-sky-200">
          <span>
            You have 1 saved scenario. Save one more scenario to compare two
            different workloads side-by-side.
          </span>
          <Link href="/" className="font-semibold underline">
            + Save Another
          </Link>
        </div>
      )}

      {refreshError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200"
        >
          {refreshError}
        </div>
      )}

      {/* Dropdown Pickers */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Compare Saved Scenarios Side-by-Side
          </h2>
          <button
            type="button"
            onClick={refreshList}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {refreshing && <Spinner className="h-3.5 w-3.5" />}
            {refreshing ? "Refreshing..." : "Refresh List"}
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="select-scenario-a"
              className="block text-xs font-semibold uppercase text-slate-500 dark:text-slate-400"
            >
              Scenario A
            </label>
            <select
              id="select-scenario-a"
              value={scenarioA.id}
              onChange={(e) => setIdA(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              {scenarios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.result.recommendation.serviceModel} /{" "}
                  {s.result.recommendation.deploymentModel})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="select-scenario-b"
              className="block text-xs font-semibold uppercase text-slate-500 dark:text-slate-400"
            >
              Scenario B
            </label>
            <select
              id="select-scenario-b"
              value={scenarioB.id}
              onChange={(e) => setIdB(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              {scenarios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.result.recommendation.serviceModel} /{" "}
                  {s.result.recommendation.deploymentModel})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Recommendations Side-by-Side */}
      <div className="grid gap-4 md:grid-cols-2">
        {[
          { tag: "Scenario A", item: scenarioA },
          { tag: "Scenario B", item: scenarioB },
        ].map(({ tag, item }) => (
          <div
            key={tag}
            className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase text-sky-600 dark:text-sky-400">
                {tag}
              </span>
              <Link
                href={`/scenario/${item.id}`}
                className="font-mono text-xs text-slate-500 hover:underline"
              >
                Open →
              </Link>
            </div>
            <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
              {item.name}
            </h3>
            <p className="mt-1 text-sm font-semibold text-sky-700 dark:text-sky-300">
              {item.result.recommendation.serviceModel} on{" "}
              {item.result.recommendation.deploymentModel} Cloud (
              {item.result.recommendation.triggeredRules.join(", ")})
            </p>
            <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-300">
              {item.result.recommendation.reasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Monthly Costs Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <h3 className="font-semibold text-slate-900 dark:text-white">
            Monthly Cost Comparison (Total INR/month)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                <th className="px-5 py-3">Cloud Model</th>
                <th className="px-4 py-3 text-right">{scenarioA.name}</th>
                <th className="px-4 py-3 text-right">{scenarioB.name}</th>
                <th className="px-5 py-3 text-right">Difference (B − A)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {scenarioA.result.costComparison.comparisons.map((rowA) => {
                const rowB = scenarioB.result.costComparison.comparisons.find(
                  (r) => r.key === rowA.key
                );
                const costB = rowB ? rowB.totalMonthlyCost : 0;
                return (
                  <tr key={rowA.key}>
                    <td className="px-5 py-3 font-medium text-slate-900 dark:text-white">
                      {rowA.category} (
                      {rowA.key === "reservedIaas" ? "Reserved" : rowA.label})
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatInr(rowA.totalMonthlyCost, {
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatInr(costB, { maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-semibold tabular-nums">
                      {formatDelta(rowA.totalMonthlyCost, costB)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inputs & Elasticity Comparison */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Workload Inputs
            </h3>
          </div>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950">
                <th className="px-4 py-2.5">Parameter</th>
                <th className="px-4 py-2.5">Scenario A</th>
                <th className="px-4 py-2.5">Scenario B</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {inputRows.map((row) => (
                <tr key={row.label}>
                  <td className="px-4 py-2.5 text-slate-500">{row.label}</td>
                  <td className="px-4 py-2.5 font-mono">{row.a}</td>
                  <td className="px-4 py-2.5 font-mono">{row.b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Elasticity Metrics
            </h3>
          </div>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950">
                <th className="px-4 py-2.5">Metric</th>
                <th className="px-4 py-2.5">Scenario A</th>
                <th className="px-4 py-2.5">Scenario B</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {elasticityRows.map((row) => (
                <tr key={row.label}>
                  <td className="px-4 py-2.5 text-slate-500">{row.label}</td>
                  <td className="px-4 py-2.5 font-mono">{row.a}</td>
                  <td className="px-4 py-2.5 font-mono">{row.b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
