import {
  ABES_CLOUD_RATE_CARD,
  CURRENCY,
  SYSTEM_PARAMS,
} from "@/lib/config";
import {
  formatInr,
  formatPercent,
  getOnPremMonthlyCostBreakdown,
  getReservedMonthlyCostInr,
} from "@/lib/format";
import {
  BuildingServerIcon,
  LayersIcon,
  ServerIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "./Icons";

/**
 * Architectural pipeline graphic for the Home hero section,
 * illustrating how CloudWise connects centralized constants to 5 cost models.
 */
export default function HeroDiagram() {
  const { iaas, reservedIaas, paas, saas, addons } = ABES_CLOUD_RATE_CARD;
  const onPremCost = getOnPremMonthlyCostBreakdown();

  const miniNodes = [
    {
      label: "IaaS",
      rate: `${formatInr(iaas.small.hourlyRateInr)}–${formatInr(iaas.large.hourlyRateInr)}/hr`,
      Icon: ServerIcon,
      tone: "text-sky-600 bg-sky-50 border-sky-200 dark:text-sky-300 dark:bg-sky-500/15 dark:border-sky-500/30",
    },
    {
      label: "Reserved",
      rate: `${formatInr(getReservedMonthlyCostInr(iaas.small.hourlyRateInr))}+/mo`,
      Icon: ShieldCheckIcon,
      tone: "text-emerald-600 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-500/15 dark:border-emerald-500/30",
    },
    {
      label: "PaaS",
      rate: `${formatInr(paas.hourlyRateInr)}/hr`,
      Icon: LayersIcon,
      tone: "text-indigo-600 bg-indigo-50 border-indigo-200 dark:text-indigo-300 dark:bg-indigo-500/15 dark:border-indigo-500/30",
    },
    {
      label: "SaaS",
      rate: `${formatInr(saas.monthlyRatePerUserInr)}/user`,
      Icon: UsersIcon,
      tone: "text-violet-600 bg-violet-50 border-violet-200 dark:text-violet-300 dark:bg-violet-500/15 dark:border-violet-500/30",
    },
    {
      label: "On-Prem",
      rate: `${formatInr(onPremCost.totalMonthlyInr, { maximumFractionDigits: 0 })}/mo`,
      Icon: BuildingServerIcon,
      tone: "text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-500/15 dark:border-amber-500/30",
    },
  ];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-50/90 p-5 shadow-inner dark:border-slate-800 dark:bg-slate-950/85">
      {/* Header status bar */}
      <div className="flex items-center justify-between border-b border-slate-200/90 pb-3 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-xs shadow-emerald-500/50" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            Advisor Architecture
          </h2>
        </div>
        <a
          href="/health"
          className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          GET /health
        </a>
      </div>

      {/* Visual Flow Diagram */}
      <div className="mt-4 space-y-2.5">
        {/* Stage 1: Single Source Config */}
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              1 · Single Source of Truth
            </p>
            <p className="mt-0.5 font-mono text-xs font-semibold text-slate-900 dark:text-white">
              lib/config.js
            </p>
          </div>
          <span className="rounded-lg bg-slate-100 px-2 py-1 font-mono text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {CURRENCY.code} {CURRENCY.symbol} · {SYSTEM_PARAMS.HOURS_PER_MONTH}h
          </span>
        </div>

        {/* Connector SVG */}
        <div className="flex justify-center" aria-hidden="true">
          <svg
            viewBox="0 0 24 20"
            className="h-5 w-6 text-sky-500/80 dark:text-sky-400/80"
            fill="none"
          >
            <path
              d="M12 1v14m0 0-4-4m4 4 4-4"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Stage 2: Guardrail Engine */}
        <div className="rounded-xl border border-sky-200/80 bg-white p-3.5 shadow-2xs dark:border-sky-500/25 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-300">
              2 · Sizing Guardrails
            </p>
            <span className="font-mono text-[11px] font-semibold text-sky-700 dark:text-sky-300">
              {formatPercent(SYSTEM_PARAMS.TARGET_UTILISATION)} cap
            </span>
          </div>

          {/* Mini Utilization Bar */}
          <div className="mt-2.5 space-y-1">
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="bg-gradient-to-r from-sky-500 to-indigo-500"
                style={{
                  width: `${Math.round(SYSTEM_PARAMS.TARGET_UTILISATION * 100)}%`,
                }}
              />
              <div
                className="bg-amber-400/75 dark:bg-amber-500/60"
                style={{
                  width: `${Math.round((1 - SYSTEM_PARAMS.TARGET_UTILISATION) * 100)}%`,
                }}
              />
            </div>
            <div className="flex justify-between font-mono text-[10px] text-slate-500 dark:text-slate-400">
              <span>Safe Load (70%)</span>
              <span>
                Burst Buffer ({SYSTEM_PARAMS.SCALE_UP_DELAY_HOURS}h scale lag)
              </span>
            </div>
          </div>
        </div>

        {/* Connector SVG */}
        <div className="flex justify-center" aria-hidden="true">
          <svg
            viewBox="0 0 24 20"
            className="h-5 w-6 text-indigo-500/80 dark:text-indigo-400/80"
            fill="none"
          >
            <path
              d="M12 1v14m0 0-4-4m4 4 4-4"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Stage 3: 5-Model Rate Output */}
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-2.5 flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              3 · 5 Deployment Models
            </p>
            <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
              +{formatInr(addons.storagePerGbMonthInr)}/GB · +
              {formatInr(addons.dataTransferOutPerGbInr)}/GB out
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {miniNodes.map(({ label, rate, Icon, tone }) => (
              <div
                key={label}
                className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 ${tone}`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <div className="min-w-0 leading-tight">
                  <p className="truncate text-[11px] font-semibold">{label}</p>
                  <p className="truncate font-mono text-[10px] opacity-85">
                    {rate}
                  </p>
                </div>
              </div>
            ))}
            <div className="flex items-center justify-center rounded-lg border border-dashed border-slate-300 px-2.5 py-1.5 font-mono text-[10px] font-medium text-slate-500 dark:border-slate-700 dark:text-slate-400">
              -{formatPercent(reservedIaas.discountRate)} Reserved
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
