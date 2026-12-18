import Link from "next/link";
import SystemParamsStrip from "@/components/SystemParamsStrip";
import WorkloadAdvisor from "@/components/WorkloadAdvisor";
import { calculateWorkloadCosts } from "@/lib/calculator";
import { CLOUD_PROVIDER, CURRENCY } from "@/lib/config";
import { DEFAULT_PRESET } from "@/lib/presets";
import { recommendCloudArchitecture } from "@/lib/recommender";

export default function HomePage() {
  // Pre-compute default preset estimate on the server for immediate first paint
  const initialCostComparison = calculateWorkloadCosts(DEFAULT_PRESET.payload);
  const initialRecommendation = recommendCloudArchitecture(
    DEFAULT_PRESET.payload,
    initialCostComparison
  );
  const initialResult = {
    input: DEFAULT_PRESET.payload,
    costComparison: initialCostComparison,
    elasticity: initialCostComparison.elasticity,
    recommendation: initialRecommendation,
  };

  return (
    <div className="space-y-10">
      {/* Compact Hero Header */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900/75">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-medium text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300">
              <span className="h-2 w-2 rounded-full bg-sky-600 dark:bg-sky-400" />
              {CLOUD_PROVIDER} ({CURRENCY.code} {CURRENCY.symbol}) • Advisor Engine
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              CloudWise Service-Model &amp; Cost Advisor
            </h1>
            <p className="text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
              Simulate your 24-hour request curve across On-Demand IaaS,
              Reserved IaaS, PaaS, SaaS, and On-Premise deployments using{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs dark:bg-slate-800">
                lib/config.js
              </code>{" "}
              and deterministic architecture rules.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/how-we-decide"
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              How We Decide
            </Link>
            <Link
              href="/compare"
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Rate Card
            </Link>
          </div>
        </div>
      </section>

      {/* Interactive Workload Form & Live Results */}
      <WorkloadAdvisor initialResult={initialResult} />

      {/* Centralized System Guardrails */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
              Active Sizing Parameters
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              All calculations read directly from{" "}
              <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs dark:bg-slate-800">
                lib/config.js
              </code>
              .
            </p>
          </div>
          <Link
            href="/how-we-decide"
            className="text-sm font-medium text-sky-600 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300"
          >
            Inspect all recommender rules →
          </Link>
        </div>

        <SystemParamsStrip />
      </section>
    </div>
  );
}
