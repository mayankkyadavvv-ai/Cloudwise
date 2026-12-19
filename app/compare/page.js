import Link from "next/link";
import RateCardSection from "@/components/RateCardSection";
import { ABES_CLOUD_RATE_CARD, CLOUD_PROVIDER, CURRENCY } from "@/lib/config";
import {
  formatInr,
  formatPercent,
  getEffectiveRps,
  getFullMonthHourlyCostInr,
  getReservedHourlyRateInr,
  getReservedMonthlyCostInr,
} from "@/lib/format";

export const metadata = {
  title: "Compare Models",
  description:
    "Compare ABES Cloud IaaS, Reserved IaaS, PaaS, SaaS, and On-Premise pricing.",
};

export default function ComparePage() {
  const { iaas, reservedIaas } = ABES_CLOUD_RATE_CARD;
  const iaasTiers = Object.values(iaas);

  return (
    <div className="space-y-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
            {CLOUD_PROVIDER} ({CURRENCY.code} {CURRENCY.symbol})
          </p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900 dark:text-white">
            Compare Models &amp; Pricing
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Side-by-side capacities, safe headroom, and 30-day baseline pricing.
          </p>
        </div>

        <Link
          href="/how-we-decide"
          className="inline-flex w-fit rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          View Decision Rules
        </Link>
      </header>

      <RateCardSection />

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
          Reserved vs. On-Demand IaaS ({formatPercent(reservedIaas.discountRate)}{" "}
          Discount)
        </h2>

        <div className="grid gap-4 sm:grid-cols-3">
          {iaasTiers.map((tier) => {
            const onDemand = getFullMonthHourlyCostInr(tier.hourlyRateInr);
            const reservedHourly = getReservedHourlyRateInr(tier.hourlyRateInr);
            const reservedMonthly = getReservedMonthlyCostInr(tier.hourlyRateInr);

            return (
              <div
                key={tier.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-slate-900 dark:text-white">
                    {tier.name}
                  </h3>
                  <span className="font-mono text-xs text-sky-600 dark:text-sky-400">
                    {getEffectiveRps(tier.capacityRps)} req/s safe
                  </span>
                </div>
                <dl className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-slate-500">On-Demand (720h)</dt>
                    <dd className="font-mono">{formatInr(onDemand)}/mo</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Reserved Rate</dt>
                    <dd className="font-mono">
                      {formatInr(reservedHourly, { maximumFractionDigits: 2 })}/hr
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2 dark:border-slate-800">
                    <dt className="font-medium">Reserved (720h)</dt>
                    <dd className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                      {formatInr(reservedMonthly)}/mo
                    </dd>
                  </div>
                </dl>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
