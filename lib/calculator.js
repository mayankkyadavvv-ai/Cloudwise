import {
  ADDON_RATES,
  CURRENCY,
  DAYS_PER_MONTH,
  HOURS_PER_MONTH,
  IAAS_VM_TIERS,
  MIN_INSTANCES,
  ON_PREMISE_SERVER,
  PAAS_INSTANCE,
  RESERVED_IAAS,
  SAAS_SUBSCRIPTION,
  SCALE_UP_DELAY_HOURS,
  TARGET_UTILISATION,
} from "./config.js";

/**
 * Round monetary values cleanly to 2 decimal places (INR paise precision).
 */
export function roundCurrency(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Core sizing formula for instances (or servers) needed in a single hour.
 * Guarantees at least MIN_INSTANCES and enforces TARGET_UTILISATION headroom.
 *
 * @param {number} rps - Requests per second during the hour.
 * @param {number} capacity - Rated capacity (req/s) of one instance/server.
 * @returns {number}
 */
export function calculateInstancesForHour(rps, capacity) {
  if (!Number.isFinite(capacity) || capacity <= 0) {
    throw new Error("Instance capacity must be a positive number.");
  }
  const safeRps = Math.max(0, Number(rps) || 0);
  return Math.max(
    MIN_INSTANCES,
    Math.ceil(safeRps / (capacity * TARGET_UTILISATION))
  );
}

/**
 * Compute shared monthly storage and outbound data transfer costs.
 */
export function calculateAddonCosts(storageGB, dataOutGB) {
  const storageCost = roundCurrency(
    storageGB * ADDON_RATES.storagePerGbMonthInr
  );
  const transferCost = roundCurrency(
    dataOutGB * ADDON_RATES.dataTransferOutPerGbInr
  );
  return { storageCost, transferCost };
}

/**
 * Build a complete monthly cost entry with separate Compute, Storage,
 * Data Transfer Out, and Total Monthly Cost fields.
 */
function buildModelCostEntry({
  key,
  label,
  category,
  computeCost,
  storageCost,
  transferCost,
  peakInstances,
  monthlyInstanceHours,
  hourlySchedule,
  unitSummary,
  notes,
}) {
  const roundedCompute = roundCurrency(computeCost);
  return {
    key,
    label,
    category,
    computeCost: roundedCompute,
    storageCost,
    transferCost,
    totalMonthlyCost: roundCurrency(
      roundedCompute + storageCost + transferCost
    ),
    peakInstances,
    monthlyInstanceHours,
    hourlySchedule,
    unitSummary,
    notes,
  };
}

/**
 * Calculate 30-day On-Demand IaaS cost for a specific VM tier (small/medium/large).
 */
export function calculateOnDemandIaasForTier(
  tier,
  trafficCurve,
  storageCost,
  transferCost
) {
  const hourlySchedule = trafficCurve.map((rps) =>
    calculateInstancesForHour(rps, tier.capacityRps)
  );
  const dailyInstanceHours = hourlySchedule.reduce((sum, n) => sum + n, 0);
  const monthlyInstanceHours = dailyInstanceHours * DAYS_PER_MONTH;
  const peakInstances = Math.max(...hourlySchedule);
  const computeCost = monthlyInstanceHours * tier.hourlyRateInr;

  return {
    tierId: tier.id,
    tierName: tier.name,
    ...buildModelCostEntry({
      key: "onDemandIaas",
      label: `On-Demand IaaS (${tier.name})`,
      category: "IaaS",
      computeCost,
      storageCost,
      transferCost,
      peakInstances,
      monthlyInstanceHours,
      hourlySchedule,
      unitSummary: `${tier.vcpu} vCPU, ${tier.ramGb} GB · ₹${tier.hourlyRateInr}/hr`,
      notes: `${monthlyInstanceHours.toLocaleString("en-IN")} instance-hrs/mo across 30 days`,
    }),
  };
}

/**
 * Calculate 30-day Reserved IaaS cost for a specific VM tier.
 * Applies the 40% discount and bills for all 720 hours/month at peak instances.
 */
export function calculateReservedIaasForTier(
  tier,
  peakRps,
  storageCost,
  transferCost
) {
  const peakInstances = calculateInstancesForHour(peakRps, tier.capacityRps);
  const discountedHourlyRate =
    tier.hourlyRateInr * (1 - RESERVED_IAAS.discountRate);
  const monthlyInstanceHours = peakInstances * RESERVED_IAAS.billedHoursPerMonth;
  const computeCost = monthlyInstanceHours * discountedHourlyRate;

  return {
    tierId: tier.id,
    tierName: tier.name,
    ...buildModelCostEntry({
      key: "reservedIaas",
      label: `Reserved IaaS (${tier.name})`,
      category: "IaaS",
      computeCost,
      storageCost,
      transferCost,
      peakInstances,
      monthlyInstanceHours,
      hourlySchedule: Array(24).fill(peakInstances),
      unitSummary: `${tier.vcpu} vCPU, ${tier.ramGb} GB · ₹${roundCurrency(
        discountedHourlyRate
      )}/hr (40% off)`,
      notes: `${peakInstances} peak instance(s) billed for all ${RESERVED_IAAS.billedHoursPerMonth} hrs/mo`,
    }),
  };
}

/**
 * Compute workload elasticity metrics from the 24-hour traffic curve and
 * elastic instance scaling schedule.
 */
export function calculateElasticityMetrics(trafficCurve, elasticSchedule) {
  const peakRps = Math.max(...trafficCurve);
  const minRps = Math.min(...trafficCurve);
  const totalRps = trafficCurve.reduce((sum, v) => sum + v, 0);
  const avgRps = roundCurrency(totalRps / trafficCurve.length);

  const peakToAvgRatio =
    avgRps > 0 ? roundCurrency(peakRps / avgRps) : 1;
  const peakToMinRatio =
    minRps > 0 ? roundCurrency(peakRps / minRps) : peakRps > 0 ? peakRps : 1;

  let pattern = "Steady";
  if (peakToAvgRatio >= 1.8) {
    pattern = "Spiky";
  } else if (peakToAvgRatio >= 1.25) {
    pattern = "Variable";
  }

  // Count how many hourly transitions require spinning up additional capacity
  // (where SCALE_UP_DELAY_HOURS = 1 hr lag applies during scale-out).
  let scaleUpTransitions = 0;
  for (let h = 1; h < elasticSchedule.length; h++) {
    if (elasticSchedule[h] > elasticSchedule[h - 1]) {
      scaleUpTransitions += 1;
    }
  }

  const peakProvisionedHours =
    Math.max(...elasticSchedule) * elasticSchedule.length;
  const actualElasticHours = elasticSchedule.reduce((sum, n) => sum + n, 0);
  const idleCapacitySavedPercent =
    peakProvisionedHours > 0
      ? roundCurrency(
          ((peakProvisionedHours - actualElasticHours) / peakProvisionedHours) *
            100
        )
      : 0;

  return {
    peakRps,
    minRps,
    avgRps,
    peakToAvgRatio,
    peakToMinRatio,
    pattern,
    scaleUpDelayHours: SCALE_UP_DELAY_HOURS,
    scaleUpTransitions,
    idleCapacitySavedPercent,
  };
}

/**
 * Compute full 30-day Monthly Cost Comparison across all five ABES Cloud models
 * plus elasticity metrics, using lib/config.js as the single source of truth.
 *
 * @param {{
 *   users: number,
 *   trafficCurve: number[],
 *   storageGB: number,
 *   dataOutGB: number,
 *   vmSize?: "auto" | "small" | "medium" | "large"
 * }} input
 */
export function calculateWorkloadCosts(input) {
  const { users, trafficCurve, storageGB, dataOutGB, vmSize = "auto" } = input;
  const peakRps = Math.max(...trafficCurve);
  const { storageCost, transferCost } = calculateAddonCosts(
    storageGB,
    dataOutGB
  );

  // Evaluate all 3 VM sizes so "auto" can select the lowest-cost fit and show comparison.
  const allTiers = Object.values(IAAS_VM_TIERS);
  const onDemandOptions = {};
  const reservedOptions = {};

  for (const tier of allTiers) {
    onDemandOptions[tier.id] = calculateOnDemandIaasForTier(
      tier,
      trafficCurve,
      storageCost,
      transferCost
    );
    reservedOptions[tier.id] = calculateReservedIaasForTier(
      tier,
      peakRps,
      storageCost,
      transferCost
    );
  }

  const pickBestTierOption = (optionsMap) =>
    Object.values(optionsMap).reduce((best, candidate) =>
      candidate.totalMonthlyCost < best.totalMonthlyCost ? candidate : best
    );

  const selectedOnDemand =
    vmSize === "auto"
      ? pickBestTierOption(onDemandOptions)
      : onDemandOptions[vmSize];

  const selectedReserved =
    vmSize === "auto"
      ? pickBestTierOption(reservedOptions)
      : reservedOptions[vmSize];

  // c) PaaS (₹6/hr, 150 req/s)
  const paasSchedule = trafficCurve.map((rps) =>
    calculateInstancesForHour(rps, PAAS_INSTANCE.capacityRps)
  );
  const paasMonthlyHours =
    paasSchedule.reduce((sum, n) => sum + n, 0) * DAYS_PER_MONTH;
  const paasModel = buildModelCostEntry({
    key: "paas",
    label: PAAS_INSTANCE.name,
    category: "PaaS",
    computeCost: paasMonthlyHours * PAAS_INSTANCE.hourlyRateInr,
    storageCost,
    transferCost,
    peakInstances: Math.max(...paasSchedule),
    monthlyInstanceHours: paasMonthlyHours,
    hourlySchedule: paasSchedule,
    unitSummary: `Managed · ${PAAS_INSTANCE.capacityRps} req/s · ₹${PAAS_INSTANCE.hourlyRateInr}/hr`,
    notes: `${paasMonthlyHours.toLocaleString(
      "en-IN"
    )} instance-hrs/mo (scales ${PAAS_INSTANCE.scaleStepInstances} at a time)`,
  });

  // d) SaaS (₹150 * users)
  const saasModel = buildModelCostEntry({
    key: "saas",
    label: SAAS_SUBSCRIPTION.name,
    category: "SaaS",
    computeCost: users * SAAS_SUBSCRIPTION.monthlyRatePerUserInr,
    storageCost,
    transferCost,
    peakInstances: null,
    monthlyInstanceHours: null,
    hourlySchedule: null,
    unitSummary: `Unlimited capacity · ₹${SAAS_SUBSCRIPTION.monthlyRatePerUserInr}/user/mo`,
    notes: `${users.toLocaleString("en-IN")} active user(s) × ₹${
      SAAS_SUBSCRIPTION.monthlyRatePerUserInr
    }/mo`,
  });

  // e) On-premise (servers needed for peak RPS * (240000/36 + 3000))
  const onPremServers = calculateInstancesForHour(
    peakRps,
    ON_PREMISE_SERVER.capacityRps
  );
  const monthlyPerServer =
    ON_PREMISE_SERVER.oneTimeHardwareCostInr /
      ON_PREMISE_SERVER.amortizationMonths +
    ON_PREMISE_SERVER.monthlyUpkeepInr;
  const onPremModel = buildModelCostEntry({
    key: "onPremise",
    label: ON_PREMISE_SERVER.name,
    category: "On-Premise",
    computeCost: onPremServers * monthlyPerServer,
    storageCost,
    transferCost,
    peakInstances: onPremServers,
    monthlyInstanceHours: onPremServers * HOURS_PER_MONTH,
    hourlySchedule: Array(24).fill(onPremServers),
    unitSummary: `${ON_PREMISE_SERVER.vcpu} vCPU, ${ON_PREMISE_SERVER.ramGb} GB · ₹${(
      ON_PREMISE_SERVER.oneTimeHardwareCostInr / 1000
    ).toFixed(0)}k / ${ON_PREMISE_SERVER.amortizationMonths}m + ₹${
      ON_PREMISE_SERVER.monthlyUpkeepInr
    }/mo`,
    notes: `${onPremServers} server(s) sized for peak ${peakRps} req/s`,
  });

  const models = {
    onDemandIaas: selectedOnDemand,
    reservedIaas: selectedReserved,
    paas: paasModel,
    saas: saasModel,
    onPremise: onPremModel,
  };

  const comparisons = [
    selectedOnDemand,
    selectedReserved,
    paasModel,
    saasModel,
    onPremModel,
  ];

  const cheapestModel = comparisons.reduce((best, item) =>
    item.totalMonthlyCost < best.totalMonthlyCost ? item : best
  );

  const elasticity = calculateElasticityMetrics(
    trafficCurve,
    selectedOnDemand.hourlySchedule
  );

  return {
    currency: CURRENCY.code,
    symbol: CURRENCY.symbol,
    hoursPerMonth: HOURS_PER_MONTH,
    daysPerMonth: DAYS_PER_MONTH,
    targetUtilisation: TARGET_UTILISATION,
    minInstances: MIN_INSTANCES,
    requestedVmSize: vmSize,
    selectedVmSize: selectedOnDemand.tierId,
    selectedReservedVmSize: selectedReserved.tierId,
    addonRates: {
      storagePerGbMonthInr: ADDON_RATES.storagePerGbMonthInr,
      dataTransferOutPerGbInr: ADDON_RATES.dataTransferOutPerGbInr,
    },
    iaasTierBreakdown: {
      onDemand: onDemandOptions,
      reserved: reservedOptions,
    },
    models,
    comparisons,
    cheapestModel: {
      key: cheapestModel.key,
      label: cheapestModel.label,
      category: cheapestModel.category,
      totalMonthlyCost: cheapestModel.totalMonthlyCost,
    },
    elasticity,
  };
}
