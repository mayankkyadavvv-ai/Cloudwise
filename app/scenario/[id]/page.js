import Link from "next/link";
import { notFound } from "next/navigation";
import CopyShareButton from "@/components/CopyShareButton";
import ResultsView from "@/components/ResultsView";
import { DatabaseConfigError, getScenarioById } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { id } = await params;
  try {
    const scenario = await getScenarioById(id);
    if (scenario) {
      return { title: `${scenario.name} | Scenario` };
    }
  } catch {
    // Fall back to default title if DB isn't reachable
  }
  return { title: "Saved Scenario" };
}

export default async function ScenarioPage({ params, searchParams }) {
  const { id } = await params;
  const query = await searchParams;
  const justSaved = query?.saved === "1";

  let scenario = null;
  let dbError = "";

  try {
    scenario = await getScenarioById(id);
  } catch (err) {
    if (err instanceof DatabaseConfigError) {
      dbError = err.message;
    } else {
      dbError =
        "Could not connect to Postgres database while loading this scenario.";
    }
  }

  if (dbError) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-amber-300 bg-amber-50 p-6 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-200"
      >
        <h1 className="text-xl font-bold">Database Connection Error</h1>
        <p className="mt-2 text-sm">{dbError}</p>
        <Link
          href="/"
          className="mt-4 inline-block text-sm font-semibold underline"
        >
          ← Back to Estimator
        </Link>
      </div>
    );
  }

  if (!scenario) {
    notFound();
  }

  const { workload, result } = scenario;
  const savedDate = new Date(scenario.created_at).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <div className="space-y-8">
      {justSaved && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-950/30 dark:text-emerald-200">
          Scenario saved to Postgres! Share URL:{" "}
          <code className="font-mono font-semibold">/scenario/{scenario.id}</code>
        </div>
      )}

      <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div>
          <span className="font-mono text-xs text-sky-600 dark:text-sky-400">
            Saved Scenario · {savedDate}
          </span>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
            {scenario.name}
          </h1>
          <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
            ID: {scenario.id}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <CopyShareButton scenarioId={scenario.id} />
          <Link
            href="/compare"
            className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
          >
            Compare Scenarios
          </Link>
          <Link
            href="/"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            New Estimate
          </Link>
        </div>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Workload Inputs
        </h2>
        <dl className="mt-3 grid gap-4 text-sm sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <dt className="text-xs text-slate-500">Users</dt>
            <dd className="font-mono font-semibold text-slate-900 dark:text-white">
              {workload.users.toLocaleString("en-IN")}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Storage</dt>
            <dd className="font-mono font-semibold text-slate-900 dark:text-white">
              {workload.storageGB} GB
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Data Out</dt>
            <dd className="font-mono font-semibold text-slate-900 dark:text-white">
              {workload.dataOutGB} GB
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">VM Size</dt>
            <dd className="font-mono font-semibold capitalize text-slate-900 dark:text-white">
              {workload.vmSize}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">OS Control</dt>
            <dd className="font-semibold text-slate-900 dark:text-white">
              {workload.needsOsControl ? "Yes" : "No"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Data On Campus</dt>
            <dd className="font-semibold text-slate-900 dark:text-white">
              {workload.dataOnCampus ? "Yes" : "No"}
            </dd>
          </div>
        </dl>
      </section>

      <ResultsView
        result={result}
        workload={workload}
        scenarioName={scenario.name}
      />
    </div>
  );
}
