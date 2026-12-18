import Link from "next/link";
import SystemParamsStrip from "@/components/SystemParamsStrip";
import {
  ABES_CLOUD_RATE_CARD,
  CLOUD_PROVIDER,
  SYSTEM_PARAMS,
} from "@/lib/config";
import {
  formatInr,
  formatPercent,
  getEffectiveRps,
  getOnPremMonthlyCostBreakdown,
  getReservedMonthlyCostInr,
} from "@/lib/format";
import {
  DEPLOYMENT_MODEL_RULES,
  RECOMMENDER_THRESHOLDS,
  SERVICE_MODEL_RULES,
} from "@/lib/recommender";

export const metadata = {
  title: "How We Decide",
  description:
    "Every calculation formula and recommender rule used by lib/calculator.js and lib/recommender.js.",
};

export default function HowWeDecidePage() {
  const { iaas, reservedIaas, paas, onPremise, addons } =
    ABES_CLOUD_RATE_CARD;
  const smallEffective = getEffectiveRps(iaas.small.capacityRps);
  const paasEffective = getEffectiveRps(paas.capacityRps);
  const reservedLargeMonthly = getReservedMonthlyCostInr(
    iaas.large.hourlyRateInr
  );
  const onPrem = getOnPremMonthlyCostBreakdown();

  const decisionSteps = [
    {
      step: "01",
      title: "Hourly Instance Sizing Formula",
      formula: `instances = Math.max(MIN_INSTANCES, Math.ceil(rps / (capacity * TARGET_UTILISATION)))`,
      explanation: `CloudWise enforces a ${formatPercent(
        SYSTEM_PARAMS.TARGET_UTILISATION
      )} target utilisation ceiling and a floor of ${
        SYSTEM_PARAMS.MIN_INSTANCES
      } instance. For example, ${iaas.small.name} (${
        iaas.small.capacityRps
      } req/s raw) supports ${smallEffective} req/s safely, while ${
        paas.name
      } (${paas.capacityRps} req/s) supports ${paasEffective} req/s safely.`,
    },
    {
      step: "02",
      title: "30-Day Compute Comparison",
      formula: `On-Demand/PaaS = sum(hourlyInstances) × ${SYSTEM_PARAMS.DAYS_PER_MONTH} × rate | Reserved = peakInstances × ${reservedIaas.billedHoursPerMonth}h × (rate × ${1 - reservedIaas.discountRate})`,
      explanation: `On-Demand IaaS and PaaS scale hour-by-hour over the 24-hour curve × ${
        SYSTEM_PARAMS.DAYS_PER_MONTH
      } days. Reserved IaaS applies a ${formatPercent(
        reservedIaas.discountRate
      )} discount for all ${
        reservedIaas.billedHoursPerMonth
      } hours on peak instances (e.g., 1 Large Reserved = ${formatInr(
        reservedLargeMonthly
      )}/mo). On-premise computes peak servers × (${formatInr(
        onPremise.oneTimeHardwareCostInr
      )}/${onPremise.amortizationMonths} + ${formatInr(
        onPrem.upkeepInr
      )}) = ${formatInr(onPrem.totalMonthlyInr, {
        maximumFractionDigits: 2,
      })}/mo per server.`,
    },
    {
      step: "03",
      title: "Separate Storage, Egress & Total",
      formula: `Total = Compute + (storageGB × ${formatInr(
        addons.storagePerGbMonthInr
      )}) + (dataOutGB × ${formatInr(addons.dataTransferOutPerGbInr)})`,
      explanation: `Storage (${formatInr(
        addons.storagePerGbMonthInr
      )}/GB-month) and Data Transfer Out (${formatInr(
        addons.dataTransferOutPerGbInr
      )}/GB) are returned separately alongside Compute and summed into Total Monthly Cost for every model.`,
    },
  ];

  return (
    <div className="space-y-10">
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
          Transparent Advisor Methodology
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          How CloudWise Decides
        </h1>
        <p className="max-w-3xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
          Every cost figure and architectural recommendation is computed
          deterministically using{" "}
          <code className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-xs dark:bg-slate-800">
            lib/config.js
          </code>
          ,{" "}
          <code className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-xs dark:bg-slate-800">
            lib/calculator.js
          </code>
          , and the exact priority-ordered rules exported by{" "}
          <code className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-xs dark:bg-slate-800">
            lib/recommender.js
          </code>{" "}
          for <strong>{CLOUD_PROVIDER}</strong>.
        </p>
      </header>

      {/* Parameter Cards */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
          1. System Guardrails &amp; Constants
        </h2>
        <SystemParamsStrip showDescriptions />
      </section>

      {/* 3-Step Pipeline */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
          2. Capacity &amp; Cost Calculation Pipeline
        </h2>
        <div className="grid gap-4 lg:grid-cols-3">
          {decisionSteps.map((item) => (
            <article
              key={item.step}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900/70"
            >
              <div>
                <span className="font-mono text-xs font-semibold text-sky-600 dark:text-sky-400">
                  STEP {item.step}
                </span>
                <h3 className="mt-1.5 text-lg font-semibold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                  {item.formula}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.explanation}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Service Model Rules */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
              3. Service Model Rules (IaaS vs. PaaS vs. SaaS)
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Evaluated in strict priority order (S1 → S4); the first matching
              rule selects the recommended Service Model.
            </p>
          </div>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
            Source: lib/recommender.js
          </span>
        </div>

        <div className="space-y-3">
          {SERVICE_MODEL_RULES.map((rule) => (
            <article
              key={rule.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/70"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="rounded-lg bg-sky-100 px-2.5 py-1 font-mono text-xs font-bold text-sky-800 dark:bg-sky-500/20 dark:text-sky-300">
                    {rule.id} · Priority {rule.priority}
                  </span>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {rule.title}
                  </h3>
                </div>
                <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-0.5 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  Recommends: {rule.outcome}
                </span>
              </div>

              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                IF {rule.conditionSummary}
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {rule.rationale}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Deployment Model Rules */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
              4. Deployment Model Rules (Public vs. Private vs. Hybrid vs.
              Community)
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Evaluated in strict priority order (D1 → D4) using residency and
              burstiness thresholds ({RECOMMENDER_THRESHOLDS.HYBRID_BURST_PEAK_TO_AVG_RATIO}x
              peak-to-avg ratio,{" "}
              {RECOMMENDER_THRESHOLDS.ON_PREMISE_SAFE_CAPACITY_RPS} req/s campus
              single-node safe limit).
            </p>
          </div>
          <Link
            href="/"
            className="text-sm font-medium text-sky-600 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300"
          >
            Test rules on live estimator →
          </Link>
        </div>

        <div className="space-y-3">
          {DEPLOYMENT_MODEL_RULES.map((rule) => (
            <article
              key={rule.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/70"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="rounded-lg bg-indigo-100 px-2.5 py-1 font-mono text-xs font-bold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300">
                    {rule.id} · Priority {rule.priority}
                  </span>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {rule.title}
                  </h3>
                </div>
                <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-0.5 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  Recommends: {rule.outcome}
                </span>
              </div>

              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                IF {rule.conditionSummary}
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {rule.rationale}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
