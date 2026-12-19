import { formatInr } from "@/lib/format";

export default function MixedPlanCard({ mixedPlan }) {
  if (!mixedPlan) return null;

  const mixLabel =
    mixedPlan.reservedInstances === 0
      ? `Pure On-Demand (${mixedPlan.maxOnDemandBurstInstances} peak instances)`
      : mixedPlan.maxOnDemandBurstInstances === 0
      ? `Pure Reserved (${mixedPlan.reservedInstances} base instances)`
      : `${mixedPlan.reservedInstances} Reserved + up to ${mixedPlan.maxOnDemandBurstInstances} On-Demand Burst`;

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            Mixed IaaS Plan Optimizer
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Tests Reserved base + On-Demand peak combinations on{" "}
            {mixedPlan.tierName}.
          </p>
        </div>

        <span className="inline-flex w-fit rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300">
          {mixLabel}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-500/30 dark:bg-indigo-950/20">
          <p className="text-xs font-medium text-indigo-700 dark:text-indigo-300">
            Optimal Mixed Monthly Total
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white">
            {formatInr(mixedPlan.totalMonthlyCost, {
              maximumFractionDigits: 2,
            })}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Reserved {formatInr(mixedPlan.reservedComputeCost)} + Burst{" "}
            {formatInr(mixedPlan.onDemandBurstComputeCost)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            vs. Pure On-Demand ({formatInr(mixedPlan.pureOnDemandCost)})
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {mixedPlan.savingsVsPureOnDemand > 0
              ? `Save ${formatInr(mixedPlan.savingsVsPureOnDemand)}/mo`
              : "₹0 (Matches)"}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {mixedPlan.savingsVsPureOnDemandPct}% total cost reduction
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            vs. Pure Reserved ({formatInr(mixedPlan.pureReservedCost)})
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {mixedPlan.savingsVsPureReserved > 0
              ? `Save ${formatInr(mixedPlan.savingsVsPureReserved)}/mo`
              : "₹0 (Matches)"}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {mixedPlan.savingsVsPureReservedPct}% total cost reduction
          </p>
        </div>
      </div>
    </section>
  );
}
