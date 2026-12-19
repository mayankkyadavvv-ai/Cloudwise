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

const round = (n) => Math.round(n * 100) / 100;

export function calculateInstancesForHour(rps, capacity) {
  if (!Number.isFinite(capacity) || capacity <= 0) {
    throw new Error("Instance capacity must be greater than 0");
  }
  const safeRps = Math.max(0, Number(rps) || 0);
  return Math.max(
    MIN_INSTANCES,
    Math.ceil(safeRps / (capacity * TARGET_UTILISATION))
  );
}

function makeCostRow(
  key,
  label,
  category,
  computeCost,
  storageCost,
  transferCost,
  extra = {}
) {
  const compute = round(computeCost);
  return {
    key,
    label,
    category,
    computeCost: compute,
    storageCost,
    transferCost,
    totalMonthlyCost: round(compute + storageCost + transferCost),
    ...extra,
  };
}

function calcOnDemandIaas(tier, trafficCurve, storageCost, transferCost) {
  const schedule = trafficCurve.map((rps) =>
    calculateInstancesForHour(rps, tier.capacityRps)
  );
  const dailyHours = schedule.reduce((sum, n) => sum + n, 0);
  const monthlyHours = dailyHours * DAYS_PER_MONTH;

  return {
    tierId: tier.id,
    tierName: tier.name,
    ...makeCostRow(
      "onDemandIaas",
      `On-Demand IaaS (${tier.name})`,
      "IaaS",
      monthlyHours * tier.hourlyRateInr,
      storageCost,
      transferCost,
      {
        peakInstances: Math.max(...schedule),
        monthlyInstanceHours: monthlyHours,
        hourlySchedule: schedule,
        unitSummary: `${tier.vcpu} vCPU, ${tier.ramGb} GB · ₹${tier.hourlyRateInr}/hr`,
        notes: `${monthlyHours.toLocaleString("en-IN")} instance-hrs/mo`,
      }
    ),
  };
}

function calcReservedIaas(tier, peakRps, storageCost, transferCost) {
  const peakInstances = calculateInstancesForHour(peakRps, tier.capacityRps);
  const discountedRate = tier.hourlyRateInr * (1 - RESERVED_IAAS.discountRate);
  const monthlyHours = peakInstances * RESERVED_IAAS.billedHoursPerMonth;

  return {
    tierId: tier.id,
    tierName: tier.name,
    ...makeCostRow(
      "reservedIaas",
      `Reserved IaaS (${tier.name})`,
      "IaaS",
      monthlyHours * discountedRate,
      storageCost,
      transferCost,
      {
        peakInstances,
        monthlyInstanceHours: monthlyHours,
        unitSummary: `${tier.vcpu} vCPU, ${tier.ramGb} GB · ₹${round(
          discountedRate
        )}/hr (40% off)`,
        notes: `${peakInstances} peak instance(s) × ${RESERVED_IAAS.billedHoursPerMonth} hrs`,
      }
    ),
  };
}

export function simulateElasticity24h({
  modelKey,
  modelLabel,
  trafficCurve,
  capacityRps,
  hourlyRateInr,
}) {
  const needed = trafficCurve.map((rps) =>
    calculateInstancesForHour(rps, capacityRps)
  );
  const fixedPeakInstances = Math.max(...needed);
  const delay = SCALE_UP_DELAY_HOURS;

  const hourly = trafficCurve.map((rps, hour) => {
    const instancesNeeded = needed[hour];
    // Newly requested scale-up instances only serve traffic from the next hour
    const prevAvailable = hour >= delay ? needed[hour - delay] : needed[0];
    const runningInstances = Math.min(instancesNeeded, prevAvailable);
    const safeCapacityRps = round(
      runningInstances * capacityRps * TARGET_UTILISATION
    );
    const slaBreach = safeCapacityRps < rps;

    return {
      hour,
      hourLabel: `${String(hour).padStart(2, "0")}:00`,
      rps,
      instancesNeeded,
      runningInstances,
      fixedPeakInstances,
      safeCapacityRps,
      slaBreach,
    };
  });

  const fixedPeakDailyHours = fixedPeakInstances * 24;
  const elasticDailyHours = needed.reduce((sum, n) => sum + n, 0);
  const overprovisioningWastePercent =
    fixedPeakDailyHours > 0
      ? round(
          ((fixedPeakDailyHours - elasticDailyHours) / fixedPeakDailyHours) *
            100
        )
      : 0;

  const fixedPeakMonthlyCost = round(
    fixedPeakInstances * HOURS_PER_MONTH * hourlyRateInr
  );
  const elasticMonthlyCost = round(
    elasticDailyHours * DAYS_PER_MONTH * hourlyRateInr
  );
  const moneySavedPerMonth = round(fixedPeakMonthlyCost - elasticMonthlyCost);

  const slaBreachHours = hourly
    .filter((item) => item.slaBreach)
    .map((item) => item.hour);

  return {
    modelKey,
    modelLabel,
    capacityRps,
    hourlyRateInr,
    fixedPeakInstances,
    fixedPeakMonthlyCost,
    elasticMonthlyCost,
    overprovisioningWastePercent,
    moneySavedPerMonth,
    slaBreachHours,
    slaBreachCount: slaBreachHours.length,
    hourly,
  };
}

export function calculateBreakEven36Months({
  onPremServers,
  transferCost,
  cheapestCloudModel,
}) {
  const monthsCount = ON_PREMISE_SERVER.amortizationMonths;
  const onPremUpfront =
    onPremServers * ON_PREMISE_SERVER.oneTimeHardwareCostInr;
  const onPremMonthlyRecurring = round(
    onPremServers * ON_PREMISE_SERVER.monthlyUpkeepInr + transferCost
  );

  let breakEvenMonth = null;
  const series = [];

  for (let month = 1; month <= monthsCount; month++) {
    const onPremCumulative = round(
      onPremUpfront + month * onPremMonthlyRecurring
    );
    const cloudCumulative = round(month * cheapestCloudModel.totalMonthlyCost);

    if (breakEvenMonth === null && onPremCumulative <= cloudCumulative) {
      breakEvenMonth = month;
    }

    series.push({
      month,
      monthLabel: `M${month}`,
      onPremCumulative,
      cloudCumulative,
    });
  }

  return {
    monthsCount,
    cheapestCloudLabel: cheapestCloudModel.label,
    cheapestCloudMonthlyCost: cheapestCloudModel.totalMonthlyCost,
    onPremServers,
    onPremUpfront,
    onPremMonthlyRecurring,
    breakEvenMonth,
    series,
  };
}

export function optimizeMixedIaasPlan({
  trafficCurve,
  vmSize = "auto",
  storageCost,
  transferCost,
  pureOnDemandCost,
  pureReservedCost,
}) {
  const candidateTiers =
    vmSize === "auto" ? Object.values(IAAS_VM_TIERS) : [IAAS_VM_TIERS[vmSize]];

  let best = null;

  for (const tier of candidateTiers) {
    const needed = trafficCurve.map((rps) =>
      calculateInstancesForHour(rps, tier.capacityRps)
    );
    const maxNeeded = Math.max(...needed);
    const discountedRate =
      tier.hourlyRateInr * (1 - RESERVED_IAAS.discountRate);

    for (let reservedCount = 0; reservedCount <= maxNeeded; reservedCount++) {
      const reservedComputeCost = round(
        reservedCount * discountedRate * RESERVED_IAAS.billedHoursPerMonth
      );

      let burstDailyHours = 0;
      let maxBurstInstances = 0;
      for (const n of needed) {
        const burst = Math.max(0, n - reservedCount);
        burstDailyHours += burst;
        if (burst > maxBurstInstances) maxBurstInstances = burst;
      }

      const burstMonthlyHours = burstDailyHours * DAYS_PER_MONTH;
      const onDemandBurstComputeCost = round(
        burstMonthlyHours * tier.hourlyRateInr
      );
      const totalComputeCost = round(
        reservedComputeCost + onDemandBurstComputeCost
      );
      const totalMonthlyCost = round(
        totalComputeCost + storageCost + transferCost
      );

      if (!best || totalMonthlyCost < best.totalMonthlyCost) {
        best = {
          tierId: tier.id,
          tierName: tier.name,
          reservedInstances: reservedCount,
          maxOnDemandBurstInstances: maxBurstInstances,
          peakTotalInstances: maxNeeded,
          burstMonthlyHours,
          reservedComputeCost,
          onDemandBurstComputeCost,
          computeCost: totalComputeCost,
          storageCost,
          transferCost,
          totalMonthlyCost,
        };
      }
    }
  }

  const savingsVsPureOnDemand = round(pureOnDemandCost - best.totalMonthlyCost);
  const savingsVsPureReserved = round(pureReservedCost - best.totalMonthlyCost);

  return {
    ...best,
    pureOnDemandCost,
    pureReservedCost,
    savingsVsPureOnDemand,
    savingsVsPureReserved,
    savingsVsPureOnDemandPct:
      pureOnDemandCost > 0
        ? round((savingsVsPureOnDemand / pureOnDemandCost) * 100)
        : 0,
    savingsVsPureReservedPct:
      pureReservedCost > 0
        ? round((savingsVsPureReserved / pureReservedCost) * 100)
        : 0,
    isHybridMix:
      best.reservedInstances > 0 && best.maxOnDemandBurstInstances > 0,
  };
}

export function calculateElasticityMetrics(trafficCurve, schedule) {
  const peakRps = Math.max(...trafficCurve);
  const minRps = Math.min(...trafficCurve);
  const avgRps = round(
    trafficCurve.reduce((sum, n) => sum + n, 0) / trafficCurve.length
  );
  const peakToAvgRatio = avgRps > 0 ? round(peakRps / avgRps) : 1;

  let pattern = "Steady";
  if (peakToAvgRatio >= 1.8) pattern = "Spiky";
  else if (peakToAvgRatio >= 1.25) pattern = "Variable";

  let scaleUpTransitions = 0;
  for (let i = 1; i < schedule.length; i++) {
    if (schedule[i] > schedule[i - 1]) scaleUpTransitions++;
  }

  const peakHours = Math.max(...schedule) * schedule.length;
  const actualHours = schedule.reduce((sum, n) => sum + n, 0);
  const idleCapacitySavedPercent =
    peakHours > 0 ? round(((peakHours - actualHours) / peakHours) * 100) : 0;

  return {
    peakRps,
    minRps,
    avgRps,
    peakToAvgRatio,
    pattern,
    scaleUpDelayHours: SCALE_UP_DELAY_HOURS,
    scaleUpTransitions,
    idleCapacitySavedPercent,
  };
}

export function calculateWorkloadCosts(input) {
  const { users, trafficCurve, storageGB, dataOutGB, vmSize = "auto" } = input;
  const peakRps = Math.max(...trafficCurve);

  const storageCost = round(storageGB * ADDON_RATES.storagePerGbMonthInr);
  const transferCost = round(dataOutGB * ADDON_RATES.dataTransferOutPerGbInr);

  const tiers = Object.values(IAAS_VM_TIERS);
  const onDemandOptions = {};
  const reservedOptions = {};

  for (const tier of tiers) {
    onDemandOptions[tier.id] = calcOnDemandIaas(
      tier,
      trafficCurve,
      storageCost,
      transferCost
    );
    reservedOptions[tier.id] = calcReservedIaas(
      tier,
      peakRps,
      storageCost,
      transferCost
    );
  }

  const pickCheapest = (map) =>
    Object.values(map).reduce((a, b) =>
      b.totalMonthlyCost < a.totalMonthlyCost ? b : a
    );

  const onDemandIaas =
    vmSize === "auto" ? pickCheapest(onDemandOptions) : onDemandOptions[vmSize];
  const reservedIaas =
    vmSize === "auto" ? pickCheapest(reservedOptions) : reservedOptions[vmSize];

  const paasSchedule = trafficCurve.map((rps) =>
    calculateInstancesForHour(rps, PAAS_INSTANCE.capacityRps)
  );
  const paasMonthlyHours =
    paasSchedule.reduce((sum, n) => sum + n, 0) * DAYS_PER_MONTH;
  const paas = makeCostRow(
    "paas",
    PAAS_INSTANCE.name,
    "PaaS",
    paasMonthlyHours * PAAS_INSTANCE.hourlyRateInr,
    storageCost,
    transferCost,
    {
      peakInstances: Math.max(...paasSchedule),
      monthlyInstanceHours: paasMonthlyHours,
      unitSummary: `Managed · ${PAAS_INSTANCE.capacityRps} req/s · ₹${PAAS_INSTANCE.hourlyRateInr}/hr`,
      notes: `${paasMonthlyHours.toLocaleString("en-IN")} instance-hrs/mo`,
    }
  );

  const saas = makeCostRow(
    "saas",
    SAAS_SUBSCRIPTION.name,
    "SaaS",
    users * SAAS_SUBSCRIPTION.monthlyRatePerUserInr,
    storageCost,
    transferCost,
    {
      unitSummary: `Unlimited capacity · ₹${SAAS_SUBSCRIPTION.monthlyRatePerUserInr}/user/mo`,
      notes: `${users.toLocaleString("en-IN")} users`,
    }
  );

  const onPremServers = calculateInstancesForHour(
    peakRps,
    ON_PREMISE_SERVER.capacityRps
  );
  const perServerMonthly =
    ON_PREMISE_SERVER.oneTimeHardwareCostInr /
      ON_PREMISE_SERVER.amortizationMonths +
    ON_PREMISE_SERVER.monthlyUpkeepInr;
  const onPremise = makeCostRow(
    "onPremise",
    ON_PREMISE_SERVER.name,
    "On-Premise",
    onPremServers * perServerMonthly,
    storageCost,
    transferCost,
    {
      peakInstances: onPremServers,
      unitSummary: `${ON_PREMISE_SERVER.vcpu} vCPU, ${ON_PREMISE_SERVER.ramGb} GB · ₹${(
        ON_PREMISE_SERVER.oneTimeHardwareCostInr / 100000
      ).toFixed(1)}L/${ON_PREMISE_SERVER.amortizationMonths}m + ₹${
        ON_PREMISE_SERVER.monthlyUpkeepInr / 1000
      }k/mo`,
      notes: `${onPremServers} server(s) for peak ${peakRps} req/s`,
    }
  );

  const comparisons = [onDemandIaas, reservedIaas, paas, saas, onPremise];
  const cheapestModel = comparisons.reduce((a, b) =>
    b.totalMonthlyCost < a.totalMonthlyCost ? b : a
  );
  const cheapestCloudModel = comparisons
    .filter((m) => m.key !== "onPremise")
    .reduce((a, b) => (b.totalMonthlyCost < a.totalMonthlyCost ? b : a));

  const selectedTier = IAAS_VM_TIERS[onDemandIaas.tierId];
  const elasticitySimulation = {
    onDemandIaas: simulateElasticity24h({
      modelKey: "onDemandIaas",
      modelLabel: onDemandIaas.label,
      trafficCurve,
      capacityRps: selectedTier.capacityRps,
      hourlyRateInr: selectedTier.hourlyRateInr,
    }),
    paas: simulateElasticity24h({
      modelKey: "paas",
      modelLabel: PAAS_INSTANCE.name,
      trafficCurve,
      capacityRps: PAAS_INSTANCE.capacityRps,
      hourlyRateInr: PAAS_INSTANCE.hourlyRateInr,
    }),
  };

  const breakEven = calculateBreakEven36Months({
    onPremServers,
    transferCost,
    cheapestCloudModel,
  });

  const mixedPlan = optimizeMixedIaasPlan({
    trafficCurve,
    vmSize,
    storageCost,
    transferCost,
    pureOnDemandCost: onDemandIaas.totalMonthlyCost,
    pureReservedCost: reservedIaas.totalMonthlyCost,
  });

  return {
    currency: CURRENCY.code,
    symbol: CURRENCY.symbol,
    hoursPerMonth: HOURS_PER_MONTH,
    daysPerMonth: DAYS_PER_MONTH,
    targetUtilisation: TARGET_UTILISATION,
    minInstances: MIN_INSTANCES,
    requestedVmSize: vmSize,
    selectedVmSize: onDemandIaas.tierId,
    models: { onDemandIaas, reservedIaas, paas, saas, onPremise },
    comparisons,
    cheapestModel: {
      key: cheapestModel.key,
      label: cheapestModel.label,
      totalMonthlyCost: cheapestModel.totalMonthlyCost,
    },
    elasticity: calculateElasticityMetrics(
      trafficCurve,
      onDemandIaas.hourlySchedule
    ),
    elasticitySimulation,
    breakEven,
    mixedPlan,
  };
}
