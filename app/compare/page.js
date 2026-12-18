import Link from "next/link";
import BaselineCostChart from "@/components/BaselineCostChart";
import {
  ArrowRightIcon,
  BuildingServerIcon,
  LayersIcon,
  ServerIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "@/components/Icons";
import RateCardSection from "@/components/RateCardSection";
import {
  ABES_CLOUD_RATE_CARD,
  CLOUD_PROVIDER,
  CURRENCY,
  SYSTEM_PARAMS,
} from "@/lib/config";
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
    "Compare all ABES Cloud IaaS, Reserved IaaS, PaaS, SaaS, and On-Premise tiers, capacities, and INR pricing.",
};

export default function ComparePage() {
  const { iaas, reservedIaas, paas, saas, onPremise } = ABES_CLOUD_RATE_CARD;
  const iaasTiers = Object.values(iaas);

  const tradeoffCards = [
    {
      model: "On-Demand IaaS",
      Icon: ServerIcon,
      iconTone: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300",
      control: "Full OS & VM control",
      scaling: `Tiered VM sizes (${iaas.small.capacityRps}–${iaas.large.capacityRps} req/s)`,
      commitment: "Zero upfront; hourly metering",
    },
    {
      model: reservedIaas.name,
      Icon: ShieldCheckIcon,
      iconTone:
        "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300",
      control: "Full OS & VM control",
      scaling: `Fixed reserved pool (${formatPercent(
        reservedIaas.discountRate
      )} savings)`,
      commitment: `${reservedIaas.billedHoursPerMonth} hrs/month flat commitment`,
    },
    {
      model: paas.name,
      Icon: LayersIcon,
      iconTone:
        "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300",
      control: "Code & runtime config only",
      scaling: `${paas.scaleStepInstances} instance (${paas.capacityRps} req/s) increments`,
      commitment: "Zero upfront; hourly metering",
    },
    {
      model: saas.name,
      Icon: UsersIcon,
      iconTone:
        "bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300",
      control: "Configuration & user access",
      scaling: "Unlimited request throughput",
      commitment: `${formatInr(saas.monthlyRatePerUserInr)} per user/month`,
    },
    {
      model: onPremise.name,
      Icon: BuildingServerIcon,
      iconTone:
        "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
      control: "Total hardware & facility control",
      scaling: `Discrete physical servers (${onPremise.capacityRps} req/s)`,
      commitment: `${formatInr(onPremise.oneTimeHardwareCostInr)} upfront capex`,
    },
  ];

  return (
    <div className="space-y-12">
      <header className="bg-cloud-grid relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900/75">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300">
              {CLOUD_PROVIDER} Rate Card ({CURRENCY.code} {CURRENCY.symbol})
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              Compare Service Models &amp; Pricing
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
              Side-by-side capacity, safe headroom (at{" "}
              {formatPercent(SYSTEM_PARAMS.TARGET_UTILISATION)} target
              utilisation), and {SYSTEM_PARAMS.HOURS_PER_MONTH}-hour monthly costs.
            </p>
          </div>

          <Link
            href="/how-we-decide"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            View Sizing Formulas
            <ArrowRightIcon />
          </Link>
        </div>
      </header>

      {/* Interactive Baseline Visual Chart */}
      <BaselineCostChart />

      {/* Main Rate Card Table + Add-on Cards */}
      <RateCardSection />

      {/* Reserved IaaS Per-Tier Breakdown */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            Reserved vs. On-Demand IaaS Savings (
            {formatPercent(reservedIaas.discountRate)} Discount)
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Reserved IaaS bills across all {reservedIaas.billedHoursPerMonth}{" "}
            hours per month and lowers effective hourly rates on every VM size.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {iaasTiers.map((tier) => {
            const onDemandMonthly = getFullMonthHourlyCostInr(tier.hourlyRateInr);
            const reservedHourly = getReservedHourlyRateInr(tier.hourlyRateInr);
            const reservedMonthly = getReservedMonthlyCostInr(tier.hourlyRateInr);
            const monthlySavings = onDemandMonthly - reservedMonthly;

            return (
              <article
                key={tier.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900/75"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {tier.name}
                  </h3>
                  <span className="rounded-md bg-sky-50 px-2 py-0.5 font-mono text-xs font-medium text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                    {getEffectiveRps(tier.capacityRps)} req/s safe
                  </span>
                </div>
                <dl className="mt-4 space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <dt className="text-slate-600 dark:text-slate-400">
                      On-Demand (720h)
                    </dt>
                    <dd className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                      {formatInr(onDemandMonthly)}/mo
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-slate-600 dark:text-slate-400">
                      Reserved Hourly
                    </dt>
                    <dd className="font-mono tabular-nums text-sky-700 dark:text-sky-300">
                      {formatInr(reservedHourly, {
                        maximumFractionDigits: 2,
                      })}
                      /hr
                    </dd>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-200 pt-2 dark:border-slate-800">
                    <dt className="font-medium text-slate-900 dark:text-white">
                      Reserved Monthly
                    </dt>
                    <dd className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                      {formatInr(reservedMonthly)}/mo (-
                      {formatInr(monthlySavings)})
                    </dd>
                  </div>
                </dl>
              </article>
            );
          })}
        </div>
      </section>

      {/* Operational Trade-Off Matrix */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
          Operational &amp; Scaling Trade-offs
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tradeoffCards.map((card) => {
            const Icon = card.Icon;
            return (
              <article
                key={card.model}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900/75"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${card.iconTone}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {card.model}
                  </h3>
                </div>
                <dl className="mt-4 space-y-2.5 text-sm">
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Control
                    </dt>
                    <dd className="text-slate-700 dark:text-slate-300">
                      {card.control}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Scaling Behaviour
                    </dt>
                    <dd className="text-slate-700 dark:text-slate-300">
                      {card.scaling}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Commitment
                    </dt>
                    <dd className="text-slate-700 dark:text-slate-300">
                      {card.commitment}
                    </dd>
                  </div>
                </dl>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
