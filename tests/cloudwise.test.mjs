import test from "node:test";
import assert from "node:assert/strict";

import {
  ADDON_RATES,
  HOURS_PER_MONTH,
  IAAS_VM_TIERS,
  MIN_INSTANCES,
  ON_PREMISE_SERVER,
  PAAS_INSTANCE,
  RESERVED_IAAS,
  SAAS_SUBSCRIPTION,
  SCALE_UP_DELAY_HOURS,
  TARGET_UTILISATION,
} from "../lib/config.js";
import {
  calculateBreakEven36Months,
  calculateInstancesForHour,
  calculateWorkloadCosts,
  optimizeMixedIaasPlan,
  simulateElasticity24h,
} from "../lib/calculator.js";
import {
  DEPLOYMENT_MODEL_RULES,
  SERVICE_MODEL_RULES,
  recommendCloudArchitecture,
} from "../lib/recommender.js";
import { WORKLOAD_PRESETS } from "../lib/presets.js";
import { validateWorkloadPayload } from "../lib/validation.js";

test("lib/config.js defines expected ABES Cloud parameters and rates", () => {
  assert.equal(TARGET_UTILISATION, 0.7);
  assert.equal(MIN_INSTANCES, 1);
  assert.equal(SCALE_UP_DELAY_HOURS, 1);
  assert.equal(HOURS_PER_MONTH, 720);

  assert.equal(IAAS_VM_TIERS.small.hourlyRateInr, 4);
  assert.equal(IAAS_VM_TIERS.small.capacityRps, 100);
  assert.equal(IAAS_VM_TIERS.medium.hourlyRateInr, 8);
  assert.equal(IAAS_VM_TIERS.medium.capacityRps, 200);
  assert.equal(IAAS_VM_TIERS.large.hourlyRateInr, 16);
  assert.equal(IAAS_VM_TIERS.large.capacityRps, 400);

  assert.equal(RESERVED_IAAS.discountRate, 0.4);
  assert.equal(RESERVED_IAAS.billedHoursPerMonth, 720);
  assert.equal(PAAS_INSTANCE.hourlyRateInr, 6);
  assert.equal(PAAS_INSTANCE.capacityRps, 150);
  assert.equal(SAAS_SUBSCRIPTION.monthlyRatePerUserInr, 150);
  assert.equal(ON_PREMISE_SERVER.oneTimeHardwareCostInr, 240000);
  assert.equal(ON_PREMISE_SERVER.amortizationMonths, 36);
  assert.equal(ON_PREMISE_SERVER.monthlyUpkeepInr, 3000);
  assert.equal(ADDON_RATES.storagePerGbMonthInr, 2);
  assert.equal(ADDON_RATES.dataTransferOutPerGbInr, 5);
});

test("calculateInstancesForHour respects MIN_INSTANCES and 70% target utilisation", () => {
  assert.equal(calculateInstancesForHour(0, 100), 1);
  assert.equal(calculateInstancesForHour(70, 100), 1);
  assert.equal(calculateInstancesForHour(71, 100), 2);
  assert.equal(calculateInstancesForHour(105, 150), 1);
  assert.equal(calculateInstancesForHour(106, 150), 2);
  assert.equal(calculateInstancesForHour(280, 400), 1);
  assert.equal(calculateInstancesForHour(281, 400), 2);
});

test("calculateWorkloadCosts separates compute, storage, transfer, and totals accurately", () => {
  const flatWorkload = {
    users: 100,
    storageGB: 50,
    dataOutGB: 20,
    vmSize: "small",
    trafficCurve: Array(24).fill(70),
  };

  const result = calculateWorkloadCosts(flatWorkload);

  for (const model of result.comparisons) {
    assert.equal(model.storageCost, 100);
    assert.equal(model.transferCost, 100);
    assert.equal(
      model.totalMonthlyCost,
      Number((model.computeCost + 200).toFixed(2))
    );
  }

  assert.equal(result.models.onDemandIaas.computeCost, 2880);
  assert.equal(result.models.reservedIaas.computeCost, 1728);
  assert.equal(result.models.paas.computeCost, 4320);
  assert.equal(result.models.saas.computeCost, 15000);
  assert.equal(result.models.onPremise.computeCost, 9666.67);
});

test("simulateElasticity24h enforces 1-hour scale-up delay and flags SLA breaches", () => {
  const curve = [50, 140, 140, ...Array(21).fill(50)];
  const sim = simulateElasticity24h({
    modelKey: "onDemandIaas",
    modelLabel: "On-Demand IaaS (IaaS Small)",
    trafficCurve: curve,
    capacityRps: 100,
    hourlyRateInr: 4,
  });

  assert.equal(sim.hourly[0].runningInstances, 1);
  assert.equal(sim.hourly[0].slaBreach, false);
  assert.equal(sim.hourly[1].instancesNeeded, 2);
  assert.equal(sim.hourly[1].runningInstances, 1);
  assert.equal(sim.hourly[1].slaBreach, true);
  assert.equal(sim.hourly[2].runningInstances, 2);
  assert.equal(sim.hourly[2].slaBreach, false);
  assert.deepEqual(sim.slaBreachHours, [1]);
  assert.equal(sim.slaBreachCount, 1);
});

test("calculateBreakEven36Months detects break-even month and cloud-always-cheaper cases", () => {
  const cloudAlwaysCheaper = calculateBreakEven36Months({
    onPremServers: 1,
    transferCost: 500,
    cheapestCloudModel: { label: "On-Demand IaaS", totalMonthlyCost: 5920 },
  });
  assert.equal(cloudAlwaysCheaper.series.length, 36);
  assert.equal(cloudAlwaysCheaper.breakEvenMonth, null);

  // 240000 + m*3500 <= m*12000 => 8500m >= 240000 => m = 29
  const breaksEven = calculateBreakEven36Months({
    onPremServers: 1,
    transferCost: 500,
    cheapestCloudModel: { label: "PaaS", totalMonthlyCost: 12000 },
  });
  assert.equal(breaksEven.breakEvenMonth, 29);
});

test("optimizeMixedIaasPlan finds cheapest Reserved + On-Demand mix for College ERP", () => {
  const erp = WORKLOAD_PRESETS.find((p) => p.id === "college-erp").payload;
  const cost = calculateWorkloadCosts(erp);
  const mix = optimizeMixedIaasPlan({
    trafficCurve: erp.trafficCurve,
    vmSize: "small",
    storageCost: 500,
    transferCost: 500,
    pureOnDemandCost: cost.models.onDemandIaas.totalMonthlyCost,
    pureReservedCost: cost.models.reservedIaas.totalMonthlyCost,
  });

  // 1 Reserved (1728) + burst On-Demand (2040) + 500 + 500 = 4768
  assert.equal(mix.reservedInstances, 1);
  assert.equal(mix.maxOnDemandBurstInstances, 2);
  assert.equal(mix.computeCost, 3768);
  assert.equal(mix.totalMonthlyCost, 4768);
  assert.ok(mix.savingsVsPureOnDemand > 0);
  assert.ok(mix.savingsVsPureReserved > 0);
});

test("recommendCloudArchitecture matches expected presets and rules", () => {
  const byId = Object.fromEntries(WORKLOAD_PRESETS.map((p) => [p.id, p.payload]));

  const erpCost = calculateWorkloadCosts(byId["college-erp"]);
  const erpRec = recommendCloudArchitecture(byId["college-erp"], erpCost);
  assert.equal(erpRec.serviceModel, "IaaS");
  assert.equal(erpRec.deploymentModel, "Hybrid");

  const foodCost = calculateWorkloadCosts(byId["food-delivery"]);
  const foodRec = recommendCloudArchitecture(byId["food-delivery"], foodCost);
  assert.equal(foodRec.serviceModel, "PaaS");
  assert.equal(foodRec.deploymentModel, "Public");

  const startupCost = calculateWorkloadCosts(byId["startup-saas"]);
  const startupRec = recommendCloudArchitecture(byId["startup-saas"], startupCost);
  assert.equal(startupRec.serviceModel, "SaaS");
  assert.equal(startupRec.deploymentModel, "Public");

  const communityInput = { ...byId["food-delivery"], sharedGovernance: true };
  const communityRec = recommendCloudArchitecture(communityInput, foodCost);
  assert.equal(communityRec.deploymentModel, "Community");

  const steadyPrivateInput = {
    ...byId["college-erp"],
    trafficCurve: Array(24).fill(50),
  };
  const privateCost = calculateWorkloadCosts(steadyPrivateInput);
  const privateRec = recommendCloudArchitecture(steadyPrivateInput, privateCost);
  assert.equal(privateRec.deploymentModel, "Private");

  assert.equal(SERVICE_MODEL_RULES.length, 4);
  assert.equal(DEPLOYMENT_MODEL_RULES.length, 4);
});

test("validateWorkloadPayload rejects bad inputs clearly", () => {
  const invalid = validateWorkloadPayload({
    users: 0,
    trafficCurve: [10, -2],
    storageGB: -1,
    dataOutGB: 5,
    needsOsControl: "yes",
    dataOnCampus: false,
    vmSize: "mega",
  });
  assert.ok(invalid.errors.length >= 4);
  assert.equal(invalid.data, null);
});
