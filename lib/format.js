import {
  CURRENCY,
  HOURS_PER_MONTH,
  ON_PREMISE_SERVER,
  RESERVED_IAAS,
  TARGET_UTILISATION,
} from "./config.js";

/**
 * Format an INR amount using Indian digit grouping (e.g., ₹2,40,000).
 */
export function formatInr(amount, { maximumFractionDigits = 0 } = {}) {
  return new Intl.NumberFormat(CURRENCY.locale, {
    style: "currency",
    currency: CURRENCY.code,
    minimumFractionDigits: 0,
    maximumFractionDigits,
  }).format(amount);
}

/**
 * Format a decimal ratio (e.g., 0.70) as a whole percentage string ("70%").
 */
export function formatPercent(ratio) {
  return `${Math.round(ratio * 100)}%`;
}

/**
 * Compute effective req/s per instance at TARGET_UTILISATION headroom.
 */
export function getEffectiveRps(nominalRps) {
  return Math.round(nominalRps * TARGET_UTILISATION);
}

/**
 * Compute the discounted hourly rate for a Reserved IaaS tier.
 */
export function getReservedHourlyRateInr(onDemandHourlyRateInr) {
  return Number(
    (onDemandHourlyRateInr * (1 - RESERVED_IAAS.discountRate)).toFixed(2)
  );
}

/**
 * Compute monthly cost for Reserved IaaS (billed for all HOURS_PER_MONTH).
 */
export function getReservedMonthlyCostInr(onDemandHourlyRateInr) {
  return Math.round(
    getReservedHourlyRateInr(onDemandHourlyRateInr) *
      RESERVED_IAAS.billedHoursPerMonth
  );
}

/**
 * Compute full-month (720-hour) cost for an hourly compute tier.
 */
export function getFullMonthHourlyCostInr(hourlyRateInr) {
  return hourlyRateInr * HOURS_PER_MONTH;
}

/**
 * Compute monthly amortized CapEx + OpEx for the On-premise Server.
 */
export function getOnPremMonthlyCostBreakdown() {
  const amortizedHardwareInr =
    ON_PREMISE_SERVER.oneTimeHardwareCostInr /
    ON_PREMISE_SERVER.amortizationMonths;
  const upkeepInr = ON_PREMISE_SERVER.monthlyUpkeepInr;

  return {
    amortizedHardwareInr,
    upkeepInr,
    totalMonthlyInr: amortizedHardwareInr + upkeepInr,
  };
}
