import { SYSTEM_PARAMS } from "@/lib/config";
import { formatPercent } from "@/lib/format";

const PARAM_CARDS = [
  {
    key: "TARGET_UTILISATION",
    label: "Target Utilisation",
    value: formatPercent(SYSTEM_PARAMS.TARGET_UTILISATION),
    note: `${SYSTEM_PARAMS.TARGET_UTILISATION.toFixed(2)} cap`,
    description: `Keeps a ${Math.round(
      (1 - SYSTEM_PARAMS.TARGET_UTILISATION) * 100
    )}% headroom buffer before scaling out to handle traffic spikes.`,
  },
  {
    key: "MIN_INSTANCES",
    label: "Minimum Instances",
    value: `${SYSTEM_PARAMS.MIN_INSTANCES}`,
    note: "instance floor",
    description: `Deployments always keep at least ${SYSTEM_PARAMS.MIN_INSTANCES} running instance during off-peak hours.`,
  },
  {
    key: "SCALE_UP_DELAY_HOURS",
    label: "Scale-Up Delay",
    value: `${SYSTEM_PARAMS.SCALE_UP_DELAY_HOURS} hr`,
    note: "boot lag",
    description: `Accounts for a ${SYSTEM_PARAMS.SCALE_UP_DELAY_HOURS}-hour provisioning delay when demand rises above capacity.`,
  },
  {
    key: "HOURS_PER_MONTH",
    label: "Billing Window",
    value: `${SYSTEM_PARAMS.HOURS_PER_MONTH} hrs`,
    note: `${SYSTEM_PARAMS.DAYS_PER_MONTH} days`,
    description: `Standardizes all monthly cost estimates on a ${SYSTEM_PARAMS.DAYS_PER_MONTH}-day (${SYSTEM_PARAMS.HOURS_PER_MONTH}-hour) cycle.`,
  },
];

export default function SystemParamsStrip({ showDescriptions = false }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {PARAM_CARDS.map((item) => (
        <div
          key={item.key}
          className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {item.label}
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {item.value}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              ({item.note})
            </span>
          </div>
          <code className="mt-2 inline-block rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {item.key}
          </code>
          {showDescriptions && (
            <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400">
              {item.description}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
