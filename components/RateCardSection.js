import {
  ABES_CLOUD_RATE_CARD,
  HOURS_PER_MONTH,
  TARGET_UTILISATION,
} from "@/lib/config";
import {
  formatInr,
  formatPercent,
  getEffectiveRps,
  getFullMonthHourlyCostInr,
  getOnPremMonthlyCostBreakdown,
  getReservedHourlyRateInr,
  getReservedMonthlyCostInr,
} from "@/lib/format";
import {
  BuildingServerIcon,
  DatabaseIcon,
  LayersIcon,
  NetworkEgressIcon,
  ServerIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "./Icons";

/**
 * Displays the complete ABES Cloud rate card directly from lib/config.js.
 */
export default function RateCardSection({ compact = false }) {
  const iaasTiers = Object.values(ABES_CLOUD_RATE_CARD.iaas);
  const { paas, saas, reservedIaas, onPremise, addons, provider } =
    ABES_CLOUD_RATE_CARD;
  const onPremCost = getOnPremMonthlyCostBreakdown();
  const targetPct = Math.round(TARGET_UTILISATION * 100);

  return (
    <section aria-labelledby="rate-card-heading" className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="rate-card-heading"
            className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white"
          >
            {provider} Rate Card
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Single source of truth imported from{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800 dark:bg-slate-800 dark:text-slate-200">
              lib/config.js
            </code>{" "}
            (30-day month = {HOURS_PER_MONTH} hours, target utilisation ={" "}
            {formatPercent(TARGET_UTILISATION)}).
          </p>
        </div>
      </div>

      {/* Compute & Service Models */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900/75">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                <th className="px-5 py-3.5">Service Model / Tier</th>
                <th className="px-5 py-3.5">Specs</th>
                <th className="px-5 py-3.5">Rated Capacity</th>
                <th className="px-5 py-3.5">
                  Safe Headroom ({formatPercent(TARGET_UTILISATION)})
                </th>
                <th className="px-5 py-3.5">Unit Rate</th>
                <th className="px-5 py-3.5 text-right">
                  {HOURS_PER_MONTH}-hr / Monthly Baseline
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
              {iaasTiers.map((tier) => (
                <tr
                  key={tier.id}
                  className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                >
                  <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-white">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300">
                        <ServerIcon className="h-3.5 w-3.5" />
                      </span>
                      <span>{tier.name}</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        On-Demand
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                    {tier.vcpu} vCPU · {tier.ramGb} GB RAM
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-slate-700 dark:text-slate-300">
                    {tier.capacityRps} req/s
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="space-y-1">
                      <span className="font-mono text-xs font-medium text-sky-700 dark:text-sky-300">
                        {getEffectiveRps(tier.capacityRps)} req/s
                      </span>
                      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-sky-500"
                          style={{ width: `${targetPct}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-slate-100">
                    {formatInr(tier.hourlyRateInr)}/hr
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono font-medium text-slate-900 dark:text-slate-100">
                    {formatInr(getFullMonthHourlyCostInr(tier.hourlyRateInr))}/mo
                  </td>
                </tr>
              ))}

              {/* Reserved IaaS summary row */}
              <tr className="bg-emerald-50/40 transition-colors hover:bg-emerald-50/70 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/35">
                <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-white">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                      <ShieldCheckIcon className="h-3.5 w-3.5" />
                    </span>
                    <span>{reservedIaas.name}</span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                      {formatPercent(reservedIaas.discountRate)} off
                    </span>
                  </div>
                </td>
                <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                  Any VM size (Small / Medium / Large)
                </td>
                <td className="px-5 py-3.5 font-mono text-xs text-slate-700 dark:text-slate-300">
                  {iaasTiers.map((tier) => tier.capacityRps).join(" / ")} req/s
                </td>
                <td className="px-5 py-3.5 font-mono text-xs font-medium text-sky-700 dark:text-sky-300">
                  {iaasTiers
                    .map((tier) => getEffectiveRps(tier.capacityRps))
                    .join(" / ")}{" "}
                  req/s
                </td>
                <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-slate-100">
                  {formatInr(getReservedHourlyRateInr(iaasTiers[0].hourlyRateInr), {
                    maximumFractionDigits: 2,
                  })}
                  {" – "}
                  {formatInr(getReservedHourlyRateInr(iaasTiers[2].hourlyRateInr), {
                    maximumFractionDigits: 2,
                  })}
                  /hr
                </td>
                <td className="px-5 py-3.5 text-right font-mono font-medium text-emerald-700 dark:text-emerald-300">
                  {formatInr(getReservedMonthlyCostInr(iaasTiers[0].hourlyRateInr))}
                  {" – "}
                  {formatInr(getReservedMonthlyCostInr(iaasTiers[2].hourlyRateInr))}
                  /mo
                </td>
              </tr>

              {/* PaaS */}
              <tr className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-white">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                      <LayersIcon className="h-3.5 w-3.5" />
                    </span>
                    <span>{paas.name}</span>
                    <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                      Step +{paas.scaleStepInstances}
                    </span>
                  </div>
                </td>
                <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                  Managed runtime · Scales {paas.scaleStepInstances} instance at a time
                </td>
                <td className="px-5 py-3.5 font-mono text-xs text-slate-700 dark:text-slate-300">
                  {paas.capacityRps} req/s
                </td>
                <td className="px-5 py-3.5">
                  <div className="space-y-1">
                    <span className="font-mono text-xs font-medium text-sky-700 dark:text-sky-300">
                      {getEffectiveRps(paas.capacityRps)} req/s
                    </span>
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-indigo-500"
                        style={{ width: `${targetPct}%` }}
                      />
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-slate-100">
                  {formatInr(paas.hourlyRateInr)}/hr
                </td>
                <td className="px-5 py-3.5 text-right font-mono font-medium text-slate-900 dark:text-slate-100">
                  {formatInr(getFullMonthHourlyCostInr(paas.hourlyRateInr))}/mo
                </td>
              </tr>

              {/* SaaS */}
              <tr className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-white">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300">
                      <UsersIcon className="h-3.5 w-3.5" />
                    </span>
                    <span>{saas.name}</span>
                  </div>
                </td>
                <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                  Turnkey multi-tenant application
                </td>
                <td className="px-5 py-3.5 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Unlimited
                </td>
                <td className="px-5 py-3.5 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Unlimited
                </td>
                <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-slate-100">
                  {formatInr(saas.monthlyRatePerUserInr)}/user/mo
                </td>
                <td className="px-5 py-3.5 text-right font-mono text-slate-600 dark:text-slate-300">
                  {formatInr(saas.monthlyRatePerUserInr)} × users
                </td>
              </tr>

              {/* On-premise */}
              <tr className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-white">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                      <BuildingServerIcon className="h-3.5 w-3.5" />
                    </span>
                    <span>{onPremise.name}</span>
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                      = VM Large
                    </span>
                  </div>
                </td>
                <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                  {onPremise.vcpu} vCPU · {onPremise.ramGb} GB RAM ·{" "}
                  {onPremise.amortizationMonths}-mo CapEx
                </td>
                <td className="px-5 py-3.5 font-mono text-xs text-slate-700 dark:text-slate-300">
                  {onPremise.capacityRps} req/s
                </td>
                <td className="px-5 py-3.5">
                  <div className="space-y-1">
                    <span className="font-mono text-xs font-medium text-sky-700 dark:text-sky-300">
                      {getEffectiveRps(onPremise.capacityRps)} req/s
                    </span>
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-amber-500"
                        style={{ width: `${targetPct}%` }}
                      />
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-slate-100">
                  {formatInr(onPremise.oneTimeHardwareCostInr)} +{" "}
                  {formatInr(onPremise.monthlyUpkeepInr)}/mo
                </td>
                <td className="px-5 py-3.5 text-right font-mono font-medium text-slate-900 dark:text-slate-100">
                  {formatInr(onPremCost.totalMonthlyInr, {
                    maximumFractionDigits: 2,
                  })}
                  /mo
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Add-on rates */}
      {!compact && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/75">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300">
              <DatabaseIcon className="h-5 w-5" />
            </span>
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Cloud Storage
                </h3>
                <span className="rounded-lg bg-sky-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                  {formatInr(addons.storagePerGbMonthInr)}/GB-month
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Persistent block/object storage billed monthly per provisioned GB.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/75">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              <NetworkEgressIcon className="h-5 w-5" />
            </span>
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Data Transfer Out (Egress)
                </h3>
                <span className="rounded-lg bg-indigo-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                  {formatInr(addons.dataTransferOutPerGbInr)}/GB
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Outbound internet bandwidth billed per GB transferred out of {provider}.
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
