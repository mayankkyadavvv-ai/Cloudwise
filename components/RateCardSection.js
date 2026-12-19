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

export default function RateCardSection() {
  const iaasTiers = Object.values(ABES_CLOUD_RATE_CARD.iaas);
  const { paas, saas, reservedIaas, onPremise, addons, provider } =
    ABES_CLOUD_RATE_CARD;
  const onPremCost = getOnPremMonthlyCostBreakdown();

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
          {provider} Rate Card
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Rates loaded from{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs dark:bg-slate-800">
            lib/config.js
          </code>{" "}
          ({HOURS_PER_MONTH} hrs/month, {formatPercent(TARGET_UTILISATION)} target
          utilisation).
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                <th className="px-5 py-3.5">Model / Tier</th>
                <th className="px-4 py-3.5">Specs</th>
                <th className="px-4 py-3.5">Rated Cap</th>
                <th className="px-4 py-3.5">
                  Safe ({formatPercent(TARGET_UTILISATION)})
                </th>
                <th className="px-4 py-3.5">Unit Rate</th>
                <th className="px-5 py-3.5 text-right">720h Monthly</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {iaasTiers.map((tier) => (
                <tr key={tier.id}>
                  <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-white">
                    {tier.name} (On-Demand)
                  </td>
                  <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                    {tier.vcpu} vCPU · {tier.ramGb} GB
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs">
                    {tier.capacityRps} req/s
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-sky-600 dark:text-sky-400">
                    {getEffectiveRps(tier.capacityRps)} req/s
                  </td>
                  <td className="px-4 py-3.5 font-medium">
                    {formatInr(tier.hourlyRateInr)}/hr
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono">
                    {formatInr(getFullMonthHourlyCostInr(tier.hourlyRateInr))}/mo
                  </td>
                </tr>
              ))}

              <tr className="bg-sky-50/40 dark:bg-sky-950/20">
                <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-white">
                  {reservedIaas.name} ({formatPercent(reservedIaas.discountRate)}{" "}
                  off)
                </td>
                <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                  Small / Medium / Large
                </td>
                <td className="px-4 py-3.5 font-mono text-xs">
                  {iaasTiers.map((t) => t.capacityRps).join(" / ")} req/s
                </td>
                <td className="px-4 py-3.5 font-mono text-xs text-sky-600 dark:text-sky-400">
                  {iaasTiers.map((t) => getEffectiveRps(t.capacityRps)).join(" / ")}{" "}
                  req/s
                </td>
                <td className="px-4 py-3.5 font-medium">
                  {formatInr(getReservedHourlyRateInr(iaasTiers[0].hourlyRateInr), {
                    maximumFractionDigits: 2,
                  })}
                  –
                  {formatInr(getReservedHourlyRateInr(iaasTiers[2].hourlyRateInr), {
                    maximumFractionDigits: 2,
                  })}
                  /hr
                </td>
                <td className="px-5 py-3.5 text-right font-mono">
                  {formatInr(getReservedMonthlyCostInr(iaasTiers[0].hourlyRateInr))}
                  –
                  {formatInr(getReservedMonthlyCostInr(iaasTiers[2].hourlyRateInr))}
                  /mo
                </td>
              </tr>

              <tr>
                <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-white">
                  {paas.name}
                </td>
                <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                  Managed · +{paas.scaleStepInstances} instance step
                </td>
                <td className="px-4 py-3.5 font-mono text-xs">
                  {paas.capacityRps} req/s
                </td>
                <td className="px-4 py-3.5 font-mono text-xs text-sky-600 dark:text-sky-400">
                  {getEffectiveRps(paas.capacityRps)} req/s
                </td>
                <td className="px-4 py-3.5 font-medium">
                  {formatInr(paas.hourlyRateInr)}/hr
                </td>
                <td className="px-5 py-3.5 text-right font-mono">
                  {formatInr(getFullMonthHourlyCostInr(paas.hourlyRateInr))}/mo
                </td>
              </tr>

              <tr>
                <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-white">
                  {saas.name}
                </td>
                <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                  Turnkey per-seat model
                </td>
                <td className="px-4 py-3.5 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                  Unlimited
                </td>
                <td className="px-4 py-3.5 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                  Unlimited
                </td>
                <td className="px-4 py-3.5 font-medium">
                  {formatInr(saas.monthlyRatePerUserInr)}/user/mo
                </td>
                <td className="px-5 py-3.5 text-right font-mono">
                  {formatInr(saas.monthlyRatePerUserInr)} × users
                </td>
              </tr>

              <tr>
                <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-white">
                  {onPremise.name}
                </td>
                <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                  {onPremise.vcpu} vCPU · {onPremise.ramGb} GB ·{" "}
                  {onPremise.amortizationMonths}m CapEx
                </td>
                <td className="px-4 py-3.5 font-mono text-xs">
                  {onPremise.capacityRps} req/s
                </td>
                <td className="px-4 py-3.5 font-mono text-xs text-sky-600 dark:text-sky-400">
                  {getEffectiveRps(onPremise.capacityRps)} req/s
                </td>
                <td className="px-4 py-3.5 font-medium">
                  {formatInr(onPremise.oneTimeHardwareCostInr)} +{" "}
                  {formatInr(onPremise.monthlyUpkeepInr)}/mo
                </td>
                <td className="px-5 py-3.5 text-right font-mono">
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

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Cloud Storage
            </h3>
            <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
              {formatInr(addons.storagePerGbMonthInr)}/GB-month
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
            Billed monthly per provisioned GB of storage.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Data Transfer Out
            </h3>
            <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
              {formatInr(addons.dataTransferOutPerGbInr)}/GB
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
            Metered per GB of outbound network egress.
          </p>
        </div>
      </div>
    </section>
  );
}
