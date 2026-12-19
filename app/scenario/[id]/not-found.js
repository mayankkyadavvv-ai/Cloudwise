import Link from "next/link";

export default function ScenarioNotFound() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
        Scenario Not Found
      </h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        The scenario ID you requested does not exist or may have been deleted.
      </p>
      <div className="mt-5 flex justify-center gap-3">
        <Link
          href="/"
          className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950"
        >
          New Estimate
        </Link>
        <Link
          href="/compare"
          className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Compare Saved
        </Link>
      </div>
    </div>
  );
}
