import Link from "next/link";
import RateCardSection from "@/components/RateCardSection";
import ScenarioCompare from "@/components/ScenarioCompare";
import { CLOUD_PROVIDER, CURRENCY } from "@/lib/config";
import { DatabaseConfigError, listScenarios } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Compare Scenarios & Pricing",
  description:
    "Compare saved CloudWise scenarios side-by-side and inspect the ABES Cloud rate card.",
};

export default async function ComparePage() {
  let scenarios = [];
  let dbConfigured = true;
  let dbError = "";

  try {
    scenarios = await listScenarios();
  } catch (err) {
    if (err instanceof DatabaseConfigError) {
      dbConfigured = false;
      dbError = err.message;
    } else {
      dbConfigured = false;
      dbError = "Could not connect to Postgres database. Verify DATABASE_URL.";
    }
  }

  return (
    <div className="space-y-12">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
            {CLOUD_PROVIDER} ({CURRENCY.code} {CURRENCY.symbol})
          </p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900 dark:text-white">
            Compare Scenarios &amp; Rate Card
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Pick two saved scenarios to compare inputs, recommendations, costs,
            and elasticity metrics.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex w-fit rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          + New Workload Estimate
        </Link>
      </header>

      <ScenarioCompare
        initialScenarios={scenarios}
        dbConfigured={dbConfigured}
        dbError={dbError}
      />

      <RateCardSection />
    </div>
  );
}
