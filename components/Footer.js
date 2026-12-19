import Link from "next/link";
import { CLOUD_PROVIDER, CURRENCY, HOURS_PER_MONTH } from "@/lib/config";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 dark:text-slate-400">
        <div>
          <span className="font-semibold text-slate-900 dark:text-white">
            CloudWise
          </span>{" "}
          · {CLOUD_PROVIDER} ({CURRENCY.code} {CURRENCY.symbol}, {HOURS_PER_MONTH}{" "}
          hrs/mo)
        </div>

        <div className="flex items-center gap-4 text-xs font-medium">
          <Link href="/" className="hover:text-slate-900 dark:hover:text-white">
            Home
          </Link>
          <Link
            href="/how-we-decide"
            className="hover:text-slate-900 dark:hover:text-white"
          >
            How We Decide
          </Link>
          <Link
            href="/compare"
            className="hover:text-slate-900 dark:hover:text-white"
          >
            Compare
          </Link>
          <a
            href="/health"
            className="font-mono text-emerald-700 hover:underline dark:text-emerald-400"
          >
            /health
          </a>
        </div>
      </div>
    </footer>
  );
}
