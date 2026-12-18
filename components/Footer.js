import Link from "next/link";
import { CLOUD_PROVIDER, CURRENCY, HOURS_PER_MONTH } from "@/lib/config";
import { CloudLogoIcon } from "./Icons";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200/80 bg-white/75 backdrop-blur-xs dark:border-slate-800/80 dark:bg-slate-950/75">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 dark:text-slate-400">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400">
            <CloudLogoIcon className="h-4 w-4" />
          </span>
          <div className="flex flex-col gap-0.5">
            <p className="font-semibold text-slate-900 dark:text-slate-200">
              CloudWise — Cloud Service-Model &amp; Cost Advisor
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {CLOUD_PROVIDER} rate card · {HOURS_PER_MONTH} hrs/month window ·{" "}
              {CURRENCY.code} ({CURRENCY.symbol})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
          <Link
            href="/"
            className="transition-colors hover:text-slate-900 dark:hover:text-white"
          >
            Home
          </Link>
          <Link
            href="/how-we-decide"
            className="transition-colors hover:text-slate-900 dark:hover:text-white"
          >
            How We Decide
          </Link>
          <Link
            href="/compare"
            className="transition-colors hover:text-slate-900 dark:hover:text-white"
          >
            Compare
          </Link>
          <a
            href="/health"
            className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            GET /health
          </a>
        </div>
      </div>
    </footer>
  );
}
