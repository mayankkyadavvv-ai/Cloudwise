import Link from "next/link";
import { formatInr } from "@/lib/format";
import BreakEvenChart from "./BreakEvenChart";
import ElasticitySimulator from "./ElasticitySimulator";
import ExportPdfButton from "./ExportPdfButton";
import MixedPlanCard from "./MixedPlanCard";

export default function ResultsView({
  result,
  workload,
  scenarioName = "CloudWise Estimate",
}) {
  const { recommendation, costComparison, elasticity } = result;
  const simData = costComparison.elasticitySimulation;

  return (
    <div className="space-y-6">
      {/* Recommendation */}
      <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-6 dark:border-sky-500/30 dark:bg-sky-950/20">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-300">
              Recommendation
            </span>
            <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              {recommendation.serviceModel} on {recommendation.deploymentModel}{" "}
              Cloud
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {recommendation.triggeredRules.map((ruleId) => (
              <Link
                key={ruleId}
                href="/how-we-decide"
                className="rounded-full border border-sky-300 bg-white px-3 py-1 font-mono text-xs font-semibold text-sky-700 dark:border-sky-500/40 dark:bg-slate-900 dark:text-sky-300"
              >
                Rule {ruleId}
              </Link>
            ))}
            <ExportPdfButton
              scenarioName={scenarioName}
              workload={workload || result.input}
              result={result}
            />
          </div>
        </div>

        <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm text-slate-700 dark:text-slate-200">
          {recommendation.reasons.map((reason, i) => (
            <li key={i}>{reason}</li>
          ))}
        </ul>
      </div>

      {/* Workload Summary Metrics */}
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
            {elasticity.scaleUpTransitions}/day ({elasticity.scaleUpDelayHours}h
            lag)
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

      {/* 24-Hour Elasticity Simulator */}
      {simData && (
        <ElasticitySimulator
          key={recommendation.serviceModel}
          elasticitySimulation={simData}
          recommendedServiceModel={recommendation.serviceModel}
        />
      )}

      {/* Monthly Cost Comparison Table */}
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
                      {formatInr(row.transferCost, {
                        maximumFractionDigits: 2,
                      })}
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

      {/* Bonus: Mixed IaaS Plan Optimizer */}
      {costComparison.mixedPlan && (
        <MixedPlanCard mixedPlan={costComparison.mixedPlan} />
      )}

      {/* Bonus: 36-Month Break-Even Chart */}
      {costComparison.breakEven && (
        <BreakEvenChart breakEven={costComparison.breakEven} />
      )}
    </div>
  );
}
