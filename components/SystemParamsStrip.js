import { SYSTEM_PARAMS } from "@/lib/config";
import { formatPercent } from "@/lib/format";
import {
  CalendarIcon,
  ClockIcon,
  GaugeIcon,
  ServerIcon,
} from "./Icons";

const PARAM_CARDS = [
  {
    key: "TARGET_UTILISATION",
    label: "Target Utilisation",
    value: formatPercent(SYSTEM_PARAMS.TARGET_UTILISATION),
    raw: `(${SYSTEM_PARAMS.TARGET_UTILISATION.toFixed(2)})`,
    Icon: GaugeIcon,
    accent:
      "border-t-sky-500 dark:border-t-sky-400",
    iconBadge:
      "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300",
    description:
      "Instances scale out before crossing 70% load so a 30% headroom buffer absorbs traffic spikes.",
  },
  {
    key: "MIN_INSTANCES",
    label: "Minimum Instances",
    value: `${SYSTEM_PARAMS.MIN_INSTANCES}`,
    raw: "instance floor",
    Icon: ServerIcon,
    accent:
      "border-t-indigo-500 dark:border-t-indigo-400",
    iconBadge:
      "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300",
    description:
      "Active deployments never scale below 1 running instance during idle or off-peak hours.",
  },
  {
    key: "SCALE_UP_DELAY_HOURS",
    label: "Scale-Up Delay",
    value: `${SYSTEM_PARAMS.SCALE_UP_DELAY_HOURS} hr`,
    raw: "provisioning lag",
    Icon: ClockIcon,
    accent:
      "border-t-amber-500 dark:border-t-amber-400",
    iconBadge:
      "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300",
    description:
      "Accounts for a 1-hour warm-up and provisioning lag whenever demand exceeds safe capacity.",
  },
  {
    key: "HOURS_PER_MONTH",
    label: "Billing Window",
    value: `${SYSTEM_PARAMS.HOURS_PER_MONTH} hrs`,
    raw: `${SYSTEM_PARAMS.DAYS_PER_MONTH} days/mo`,
    Icon: CalendarIcon,
    accent:
      "border-t-emerald-500 dark:border-t-emerald-400",
    iconBadge:
      "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300",
    description:
      "All monthly run-rate and reserved commitments standardize on a 30-day (720-hour) cycle.",
  },
];

export default function SystemParamsStrip({ showDescriptions = false }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {PARAM_CARDS.map((item) => {
        const Icon = item.Icon;
        return (
          <div
            key={item.key}
            className={`group rounded-2xl border border-t-2 border-slate-200 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/75 ${item.accent}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {item.label}
              </span>
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${item.iconBadge}`}
              >
                <Icon className="h-4 w-4" />
              </span>
            </div>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
                {item.value}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {item.raw}
              </span>
            </div>

            <div className="mt-2">
              <code className="inline-block rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {item.key}
              </code>
            </div>

            {showDescriptions && (
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {item.description}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
