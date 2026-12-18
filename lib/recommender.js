import {
  ON_PREMISE_SERVER,
  PAAS_INSTANCE,
  RESERVED_IAAS,
  SAAS_SUBSCRIPTION,
  TARGET_UTILISATION,
} from "./config.js";

/**
 * Threshold constants used by the recommendation engine.
 * Exported alongside the rule catalog so /how-we-decide reflects exact logic.
 */
export const RECOMMENDER_THRESHOLDS = Object.freeze({
  SAAS_SMALL_TEAM_MAX_USERS: 50,
  SAAS_LOW_RPS_MAX_PEAK: 100,
  SAAS_COST_TOLERANCE_RATIO: 1.35,
  SAAS_DIRECT_CHOSEN_USERS: 25,
  PAAS_SPIKY_PEAK_TO_AVG_RATIO: 1.5,
  PAAS_COST_TOLERANCE_RATIO: 1.2,
  HYBRID_BURST_PEAK_TO_AVG_RATIO: 1.8,
  ON_PREMISE_SAFE_CAPACITY_RPS:
    ON_PREMISE_SERVER.capacityRps * TARGET_UTILISATION,
});

/**
 * Complete catalog of Service Model decision rules evaluated in priority order.
 * Rendered directly on /how-we-decide so documentation never drifts from code.
 */
export const SERVICE_MODEL_RULES = Object.freeze([
  {
    id: "S1",
    priority: 1,
    outcome: "IaaS",
    title: "OS-Level Control Requirement",
    conditionSummary: "needsOsControl === true",
    rationale:
      "When an application requires custom OS kernels, system packages, or root VM administration, PaaS and SaaS abstractions are insufficient, so IaaS is mandatory.",
  },
  {
    id: "S2",
    priority: 2,
    outcome: "SaaS",
    title: "Small Team & Low-Ops Turnkey Fit",
    conditionSummary: `needsOsControl === false AND dataOnCampus === false AND users <= ${RECOMMENDER_THRESHOLDS.SAAS_SMALL_TEAM_MAX_USERS} AND peakRps <= ${RECOMMENDER_THRESHOLDS.SAAS_LOW_RPS_MAX_PEAK} AND (users <= ${RECOMMENDER_THRESHOLDS.SAAS_DIRECT_CHOSEN_USERS} OR saasCost <= min(paasCost, onDemandIaasCost) * ${RECOMMENDER_THRESHOLDS.SAAS_COST_TOLERANCE_RATIO})`,
    rationale: `At ₹${SAAS_SUBSCRIPTION.monthlyRatePerUserInr}/user/month with unlimited throughput, small teams avoid server provisioning, scaling rules, and DevOps overhead entirely.`,
  },
  {
    id: "S3",
    priority: 3,
    outcome: "PaaS",
    title: "Elastic / Low-Ops Application Scaling",
    conditionSummary: `needsOsControl === false AND (peakToAvgRatio >= ${RECOMMENDER_THRESHOLDS.PAAS_SPIKY_PEAK_TO_AVG_RATIO} OR paasCost <= bestIaasCost * ${RECOMMENDER_THRESHOLDS.PAAS_COST_TOLERANCE_RATIO})`,
    rationale: `Without OS-level requirements, PaaS App Instances (₹${PAAS_INSTANCE.hourlyRateInr}/hr, ${PAAS_INSTANCE.capacityRps} req/s, scaling ${PAAS_INSTANCE.scaleStepInstances} instance at a time) absorb variable traffic cleanly while eliminating VM maintenance.`,
  },
  {
    id: "S4",
    priority: 4,
    outcome: "IaaS",
    title: "Steady High-Volume Cost Optimization (Fallback)",
    conditionSummary:
      "needsOsControl === false AND steady load makes On-Demand/Reserved IaaS >20% cheaper than PaaS",
    rationale: `For predictable high-throughput workloads where PaaS costs noticeably more than right-sized VMs or ${Math.round(
      RESERVED_IAAS.discountRate * 100
    )}%-discounted Reserved IaaS, IaaS provides the lowest unit compute cost.`,
  },
]);

/**
 * Complete catalog of Deployment Model decision rules evaluated in priority order.
 */
export const DEPLOYMENT_MODEL_RULES = Object.freeze([
  {
    id: "D1",
    priority: 1,
    outcome: "Hybrid",
    title: "On-Campus Residency with Elastic Bursting",
    conditionSummary: `dataOnCampus === true AND (peakToAvgRatio >= ${RECOMMENDER_THRESHOLDS.HYBRID_BURST_PEAK_TO_AVG_RATIO} OR peakRps > ${RECOMMENDER_THRESHOLDS.ON_PREMISE_SAFE_CAPACITY_RPS} req/s)`,
    rationale:
      "Sensitive databases remain on campus while spiky or high-peak compute demand bursts into public cloud instances instead of over-buying idle physical servers.",
  },
  {
    id: "D2",
    priority: 2,
    outcome: "Private",
    title: "Strict On-Campus Data & Steady Contained Load",
    conditionSummary: `dataOnCampus === true AND peakToAvgRatio < ${RECOMMENDER_THRESHOLDS.HYBRID_BURST_PEAK_TO_AVG_RATIO} AND peakRps <= ${RECOMMENDER_THRESHOLDS.ON_PREMISE_SAFE_CAPACITY_RPS} req/s`,
    rationale:
      "When data must remain on campus and traffic stays steady within campus capacity, a dedicated Private environment keeps everything local with predictable utilization.",
  },
  {
    id: "D3",
    priority: 3,
    outcome: "Community",
    title: "Shared Multi-Institution Governance",
    conditionSummary:
      "dataOnCampus === false AND sharedGovernance === true (consortium / regulated sector pool)",
    rationale:
      "Multiple organizations in the same sector (e.g., university consortiums or healthcare networks) share dedicated compliant infrastructure and split operational costs.",
  },
  {
    id: "D4",
    priority: 4,
    outcome: "Public",
    title: "Standard Elastic Internet-Facing Deployment",
    conditionSummary: "dataOnCampus === false AND sharedGovernance === false",
    rationale:
      "With no on-campus residency constraint, Public cloud delivers immediate pay-as-you-go elasticity, zero upfront hardware CapEx, and automated scaling.",
  },
]);

function formatInrSimple(amount) {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

/**
 * Recommend ONE Service Model (IaaS | PaaS | SaaS) and ONE Deployment Model
 * (Public | Private | Hybrid | Community) with clear bullet-point reasons.
 *
 * @param {{
 *   users: number,
 *   storageGB: number,
 *   dataOutGB: number,
 *   needsOsControl: boolean,
 *   dataOnCampus: boolean,
 *   sharedGovernance?: boolean,
 * }} input
 * @param {ReturnType<import("./calculator").calculateWorkloadCosts>} costAnalysis
 */
export function recommendCloudArchitecture(input, costAnalysis) {
  const {
    users,
    needsOsControl,
    dataOnCampus,
    sharedGovernance = false,
  } = input;

  const { models, elasticity } = costAnalysis;
  const {
    onDemandIaas,
    reservedIaas,
    paas,
    saas,
    onPremise,
  } = models;

  const bestIaas =
    reservedIaas.totalMonthlyCost < onDemandIaas.totalMonthlyCost
      ? reservedIaas
      : onDemandIaas;

  const reasons = [];
  const triggeredRules = [];

  // --- 1. Service Model Selection (IaaS vs PaaS vs SaaS) ---
  let serviceModel;

  if (needsOsControl) {
    serviceModel = "IaaS";
    triggeredRules.push("S1");
    reasons.push(
      `OS-level control is required, ruling out PaaS and SaaS abstractions in favor of full VM access under ${serviceModel}.`
    );
    reasons.push(
      `Within IaaS, ${bestIaas.label} is the most economical option at ${formatInrSimple(
        bestIaas.totalMonthlyCost
      )}/month (compute ${formatInrSimple(bestIaas.computeCost)}/month).`
    );
  } else if (
    !dataOnCampus &&
    users <= RECOMMENDER_THRESHOLDS.SAAS_SMALL_TEAM_MAX_USERS &&
    elasticity.peakRps <= RECOMMENDER_THRESHOLDS.SAAS_LOW_RPS_MAX_PEAK &&
    (users <= RECOMMENDER_THRESHOLDS.SAAS_DIRECT_CHOSEN_USERS ||
      saas.totalMonthlyCost <=
        Math.min(paas.totalMonthlyCost, onDemandIaas.totalMonthlyCost) *
          RECOMMENDER_THRESHOLDS.SAAS_COST_TOLERANCE_RATIO)
  ) {
    serviceModel = "SaaS";
    triggeredRules.push("S2");
    reasons.push(
      `Small team profile (${users} users, peak ${elasticity.peakRps} req/s) with no OS-level or on-campus lock-in favors turnkey SaaS at ${formatInrSimple(
        saas.totalMonthlyCost
      )}/month.`
    );
    reasons.push(
      `SaaS removes server management, patching, and capacity-planning risk for a low-ops team while providing unlimited throughput.`
    );
  } else if (
    elasticity.peakToAvgRatio >=
      RECOMMENDER_THRESHOLDS.PAAS_SPIKY_PEAK_TO_AVG_RATIO ||
    paas.totalMonthlyCost <=
      bestIaas.totalMonthlyCost * RECOMMENDER_THRESHOLDS.PAAS_COST_TOLERANCE_RATIO
  ) {
    serviceModel = "PaaS";
    triggeredRules.push("S3");
    reasons.push(
      `No OS-level control is needed and traffic is ${elasticity.pattern.toLowerCase()} (peak-to-average ratio ${
        elasticity.peakToAvgRatio
      }x), making PaaS ideal at ${formatInrSimple(paas.totalMonthlyCost)}/month.`
    );
    reasons.push(
      `PaaS scales ${PAAS_INSTANCE.scaleStepInstances} instance at a time (${PAAS_INSTANCE.capacityRps} req/s each at ₹${PAAS_INSTANCE.hourlyRateInr}/hr) without VM administration, and avoids high per-user SaaS fees (${formatInrSimple(
        saas.totalMonthlyCost
      )}/month for ${users.toLocaleString("en-IN")} users).`
    );
  } else {
    serviceModel = "IaaS";
    triggeredRules.push("S4");
    reasons.push(
      `Steady workload profile (peak-to-average ratio ${elasticity.peakToAvgRatio}x) makes ${bestIaas.label} (${formatInrSimple(
        bestIaas.totalMonthlyCost
      )}/month) meaningfully cheaper than PaaS (${formatInrSimple(
        paas.totalMonthlyCost
      )}/month).`
    );
  }

  // --- 2. Deployment Model Selection (Public vs Private vs Hybrid vs Community) ---
  let deploymentModel;

  if (dataOnCampus) {
    const exceedsSingleCampusNode =
      elasticity.peakRps >
      RECOMMENDER_THRESHOLDS.ON_PREMISE_SAFE_CAPACITY_RPS;
    const isBursty =
      elasticity.peakToAvgRatio >=
      RECOMMENDER_THRESHOLDS.HYBRID_BURST_PEAK_TO_AVG_RATIO;

    if (isBursty || exceedsSingleCampusNode) {
      deploymentModel = "Hybrid";
      triggeredRules.push("D1");
      reasons.push(
        `Data must stay on campus, while ${
          isBursty
            ? `spiky traffic (${elasticity.peakToAvgRatio}x peak-to-average)`
            : `high peak demand (${elasticity.peakRps} req/s > ${RECOMMENDER_THRESHOLDS.ON_PREMISE_SAFE_CAPACITY_RPS} req/s safe single-server limit)`
        } favors a Hybrid model that keeps sensitive data local and bursts stateless compute to the cloud.`
      );
    } else {
      deploymentModel = "Private";
      triggeredRules.push("D2");
      reasons.push(
        `Data must remain on campus and steady traffic (peak ${elasticity.peakRps} req/s, ${elasticity.peakToAvgRatio}x ratio) fits cleanly within dedicated Private infrastructure (On-Premise baseline ${formatInrSimple(
          onPremise.totalMonthlyCost
        )}/month).`
      );
    }
  } else if (sharedGovernance) {
    deploymentModel = "Community";
    triggeredRules.push("D3");
    reasons.push(
      "Shared governance across partner institutions with common compliance requirements maps best to a Community cloud deployment."
    );
  } else {
    deploymentModel = "Public";
    triggeredRules.push("D4");
    reasons.push(
      `No on-campus data restriction applies, so Public cloud maximizes elasticity (saving ${elasticity.idleCapacitySavedPercent}% idle instance-hours vs. peak-provisioned capacity) with zero upfront hardware CapEx.`
    );
  }

  return {
    serviceModel,
    deploymentModel,
    reasons,
    triggeredRules,
  };
}
