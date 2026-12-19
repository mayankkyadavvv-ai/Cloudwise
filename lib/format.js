import {
  CURRENCY,
  HOURS_PER_MONTH,
  ON_PREMISE_SERVER,
  RESERVED_IAAS,
  TARGET_UTILISATION,
} from "./config.js";

export function formatInr(amount, { maximumFractionDigits = 0 } = {}) {
  return new Intl.NumberFormat(CURRENCY.locale, {
    style: "currency",
    currency: CURRENCY.code,
    minimumFractionDigits: 0,
    maximumFractionDigits,
  }).format(amount);
}

export function formatPercent(ratio) {
  return `${Math.round(ratio * 100)}%`;
}

export function getEffectiveRps(nominalRps) {
  return Math.round(nominalRps * TARGET_UTILISATION);
}

export function getReservedHourlyRateInr(onDemandRate) {
  return Number((onDemandRate * (1 - RESERVED_IAAS.discountRate)).toFixed(2));
}

export function getReservedMonthlyCostInr(onDemandRate) {
  return Math.round(
    getReservedHourlyRateInr(onDemandRate) * RESERVED_IAAS.billedHoursPerMonth
  );
}

export function getFullMonthHourlyCostInr(hourlyRate) {
  return hourlyRate * HOURS_PER_MONTH;
}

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
