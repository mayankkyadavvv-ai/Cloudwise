import Link from "next/link";
import SystemParamsStrip from "@/components/SystemParamsStrip";
import WorkloadAdvisor from "@/components/WorkloadAdvisor";
import { calculateWorkloadCosts } from "@/lib/calculator";
import { CLOUD_PROVIDER, CURRENCY } from "@/lib/config";
import { DEFAULT_PRESET } from "@/lib/presets";
import { recommendCloudArchitecture } from "@/lib/recommender";

export default function HomePage() {
  const costComparison = calculateWorkloadCosts(DEFAULT_PRESET.payload);
  const recommendation = recommendCloudArchitecture(
    DEFAULT_PRESET.payload,
    costComparison
  );

  const initialResult = {
    input: DEFAULT_PRESET.payload,
    costComparison,
    elasticity: costComparison.elasticity,
    recommendation,
  };

  return (
    <div className="space-y-10">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <span className="inline-block rounded-full bg-sky-50 px-3 py-1 text-xs font-medium text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
              {CLOUD_PROVIDER} ({CURRENCY.code} {CURRENCY.symbol})
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              CloudWise Service-Model &amp; Cost Advisor
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Compare 30-day costs across IaaS, Reserved IaaS, PaaS, SaaS, and
              On-Premise setups from your 24-hour traffic curve.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/how-we-decide"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              How We Decide
            </Link>
            <Link
              href="/compare"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Rate Card
            </Link>
          </div>
        </div>
      </section>

      <WorkloadAdvisor initialResult={initialResult} />

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          System Guardrails
        </h2>
        <SystemParamsStrip />
      </section>
    </div>
  );
}
