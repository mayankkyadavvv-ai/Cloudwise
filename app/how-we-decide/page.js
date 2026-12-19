import Link from "next/link";
import SystemParamsStrip from "@/components/SystemParamsStrip";
import {
  ADDON_RATES,
  CLOUD_PROVIDER,
  DAYS_PER_MONTH,
  HOURS_PER_MONTH,
  ON_PREMISE_SERVER,
  RESERVED_IAAS,
  TARGET_UTILISATION,
} from "@/lib/config";
import { formatInr } from "@/lib/format";
import { DEPLOYMENT_MODEL_RULES, SERVICE_MODEL_RULES } from "@/lib/recommender";

export const metadata = {
  title: "How We Decide",
  description:
    "System parameters, cost formulas, and recommendation rules used by CloudWise.",
};

export default function HowWeDecidePage() {
  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
          {CLOUD_PROVIDER} Logic
        </p>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
          How CloudWise Decides
        </h1>
        <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-300">
          All sizing rules come from{" "}
          <code className="rounded bg-slate-200 px-1 py-0.5 font-mono text-xs dark:bg-slate-800">
            lib/config.js
          </code>{" "}
          and{" "}
          <code className="rounded bg-slate-200 px-1 py-0.5 font-mono text-xs dark:bg-slate-800">
            lib/recommender.js
          </code>
          .
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
          1. System Parameters
        </h2>
        <SystemParamsStrip showDescriptions />
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
          2. Cost Calculation Formula
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Hourly Instances
            </h3>
            <code className="mt-2 block rounded-lg bg-slate-50 p-2.5 font-mono text-xs dark:bg-slate-950">
              Math.max(MIN_INSTANCES, Math.ceil(rps / (capacity *{" "}
              {TARGET_UTILISATION.toFixed(2)})))
            </code>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              {DAYS_PER_MONTH}-Day Compute
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              On-Demand &amp; PaaS sum hourly instances × {DAYS_PER_MONTH}{" "}
              days. Reserved bills peak instances × {HOURS_PER_MONTH}h at{" "}
              {Math.round(RESERVED_IAAS.discountRate * 100)}% off. On-Premise
              uses peak servers × (
              {ON_PREMISE_SERVER.oneTimeHardwareCostInr.toLocaleString("en-IN")}
              /{ON_PREMISE_SERVER.amortizationMonths} +{" "}
              {ON_PREMISE_SERVER.monthlyUpkeepInr.toLocaleString("en-IN")}).
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Monthly Total
            </h3>
            <code className="mt-2 block rounded-lg bg-slate-50 p-2.5 font-mono text-xs dark:bg-slate-950">
              Compute + (storageGB × {formatInr(ADDON_RATES.storagePerGbMonthInr)}) + (dataOutGB × {formatInr(ADDON_RATES.dataTransferOutPerGbInr)})
            </code>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
          3. Service Model Rules (IaaS / PaaS / SaaS)
        </h2>
        <div className="space-y-3">
          {SERVICE_MODEL_RULES.map((rule) => (
            <div
              key={rule.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  {rule.id}: {rule.title}
                </h3>
                <span className="rounded-full bg-sky-50 px-3 py-0.5 text-xs font-semibold text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                  → {rule.outcome}
                </span>
              </div>
              <code className="mt-2 block rounded-lg bg-slate-50 p-2 font-mono text-xs dark:bg-slate-950">
                if ({rule.conditionSummary})
              </code>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                {rule.rationale}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            4. Deployment Model Rules (Public / Private / Hybrid / Community)
          </h2>
          <Link
            href="/"
            className="text-sm font-medium text-sky-600 hover:underline dark:text-sky-400"
          >
            Try Estimator →
          </Link>
        </div>
        <div className="space-y-3">
          {DEPLOYMENT_MODEL_RULES.map((rule) => (
            <div
              key={rule.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  {rule.id}: {rule.title}
                </h3>
                <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                  → {rule.outcome}
                </span>
              </div>
              <code className="mt-2 block rounded-lg bg-slate-50 p-2 font-mono text-xs dark:bg-slate-950">
                if ({rule.conditionSummary})
              </code>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                {rule.rationale}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
