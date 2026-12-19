import {
  ON_PREMISE_SERVER,
  PAAS_INSTANCE,
  RESERVED_IAAS,
  SAAS_SUBSCRIPTION,
  TARGET_UTILISATION,
} from "./config.js";

export const RECOMMENDER_THRESHOLDS = {
  SAAS_SMALL_TEAM_MAX_USERS: 50,
  SAAS_LOW_RPS_MAX_PEAK: 100,
  SAAS_COST_TOLERANCE_RATIO: 1.35,
  SAAS_DIRECT_CHOSEN_USERS: 25,
  PAAS_SPIKY_PEAK_TO_AVG_RATIO: 1.5,
  PAAS_COST_TOLERANCE_RATIO: 1.2,
  HYBRID_BURST_PEAK_TO_AVG_RATIO: 1.8,
  ON_PREMISE_SAFE_CAPACITY_RPS:
    ON_PREMISE_SERVER.capacityRps * TARGET_UTILISATION,
};

export const SERVICE_MODEL_RULES = [
  {
    id: "S1",
    priority: 1,
    outcome: "IaaS",
    title: "OS-Level Control Needed",
    conditionSummary: "needsOsControl === true",
    rationale:
      "Custom OS packages, kernel tuning, or root VM access require IaaS.",
  },
  {
    id: "S2",
    priority: 2,
    outcome: "SaaS",
    title: "Small Team & Low-Ops Turnkey Fit",
    conditionSummary:
      "needsOsControl === false && dataOnCampus === false && users <= 50 && peakRps <= 100 && (users <= 25 || saasCost <= min(paas, onDemand) * 1.35)",
    rationale: `At ₹${SAAS_SUBSCRIPTION.monthlyRatePerUserInr}/user/mo with unlimited capacity, small teams skip server setup and DevOps overhead.`,
  },
  {
    id: "S3",
    priority: 3,
    outcome: "PaaS",
    title: "Spiky Traffic or Competitive Managed Scaling",
    conditionSummary:
      "needsOsControl === false && (peakToAvgRatio >= 1.5 || paasCost <= bestIaasCost * 1.2)",
    rationale: `PaaS (₹${PAAS_INSTANCE.hourlyRateInr}/hr, ${PAAS_INSTANCE.capacityRps} req/s) scales 1 instance at a time without VM maintenance.`,
  },
  {
    id: "S4",
    priority: 4,
    outcome: "IaaS",
    title: "Steady High-Volume Cost Optimization",
    conditionSummary:
      "needsOsControl === false && steady load makes IaaS cheaper than PaaS",
    rationale: `Predictable workloads save money using right-sized or ${Math.round(
      RESERVED_IAAS.discountRate * 100
    )}% discounted Reserved IaaS.`,
  },
];

export const DEPLOYMENT_MODEL_RULES = [
  {
    id: "D1",
    priority: 1,
    outcome: "Hybrid",
    title: "On-Campus Data with Elastic Peaks",
    conditionSummary: `dataOnCampus === true && (peakToAvgRatio >= ${RECOMMENDER_THRESHOLDS.HYBRID_BURST_PEAK_TO_AVG_RATIO} || peakRps > ${Math.round(
      RECOMMENDER_THRESHOLDS.ON_PREMISE_SAFE_CAPACITY_RPS
    )} req/s)`,
    rationale:
      "Sensitive data stays on campus while burst traffic scales out on public cloud compute.",
  },
  {
    id: "D2",
    priority: 2,
    outcome: "Private",
    title: "On-Campus Data with Steady Load",
    conditionSummary: `dataOnCampus === true && peakToAvgRatio < ${RECOMMENDER_THRESHOLDS.HYBRID_BURST_PEAK_TO_AVG_RATIO} && peakRps <= ${Math.round(
      RECOMMENDER_THRESHOLDS.ON_PREMISE_SAFE_CAPACITY_RPS
    )} req/s`,
    rationale:
      "Steady traffic fits inside dedicated campus infrastructure without paying for idle burst servers.",
  },
  {
    id: "D3",
    priority: 3,
    outcome: "Community",
    title: "Shared Multi-Org Governance",
    conditionSummary: "dataOnCampus === false && sharedGovernance === true",
    rationale:
      "Partner institutions with shared compliance rules split dedicated infrastructure costs.",
  },
  {
    id: "D4",
    priority: 4,
    outcome: "Public",
    title: "Standard Elastic Cloud Deployment",
    conditionSummary: "dataOnCampus === false && sharedGovernance === false",
    rationale:
      "No campus data restriction allows full pay-as-you-go elasticity with zero hardware CapEx.",
  },
];

const formatRupees = (amount) =>
  `₹${Math.round(amount).toLocaleString("en-IN")}`;

export function recommendCloudArchitecture(input, costAnalysis) {
  const { users, needsOsControl, dataOnCampus, sharedGovernance = false } =
    input;
  const { models, elasticity } = costAnalysis;
  const { onDemandIaas, reservedIaas, paas, saas, onPremise } = models;

  const bestIaas =
    reservedIaas.totalMonthlyCost < onDemandIaas.totalMonthlyCost
      ? reservedIaas
      : onDemandIaas;

  const reasons = [];
  const triggeredRules = [];

  // 1. Pick Service Model: IaaS, PaaS, or SaaS
  let serviceModel;

  if (needsOsControl) {
    serviceModel = "IaaS";
    triggeredRules.push("S1");
    reasons.push(
      `OS-level control is required, so IaaS is needed for full VM/OS access.`
    );
    reasons.push(
      `Best IaaS option is ${bestIaas.label} at ${formatRupees(
        bestIaas.totalMonthlyCost
      )}/month.`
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
      `Small team (${users} users, peak ${elasticity.peakRps} req/s) fits turnkey SaaS at ${formatRupees(
        saas.totalMonthlyCost
      )}/month.`
    );
    reasons.push(
      `Zero server maintenance or scaling management needed for a small team.`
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
      `${elasticity.pattern} traffic (${elasticity.peakToAvgRatio}x peak-to-avg) without OS lock-in suits PaaS at ${formatRupees(
        paas.totalMonthlyCost
      )}/month.`
    );
    reasons.push(
      `Scales 1 instance at a time (${PAAS_INSTANCE.capacityRps} req/s @ ₹${PAAS_INSTANCE.hourlyRateInr}/hr) and avoids ${formatRupees(
        saas.totalMonthlyCost
      )}/month per-user SaaS cost.`
    );
  } else {
    serviceModel = "IaaS";
    triggeredRules.push("S4");
    reasons.push(
      `Steady demand (${elasticity.peakToAvgRatio}x ratio) makes ${bestIaas.label} (${formatRupees(
        bestIaas.totalMonthlyCost
      )}/month) cheaper than PaaS (${formatRupees(paas.totalMonthlyCost)}/month).`
    );
  }

  // 2. Pick Deployment Model: Public, Private, Hybrid, or Community
  let deploymentModel;

  if (dataOnCampus) {
    const exceedsNode =
      elasticity.peakRps > RECOMMENDER_THRESHOLDS.ON_PREMISE_SAFE_CAPACITY_RPS;
    const isBursty =
      elasticity.peakToAvgRatio >=
      RECOMMENDER_THRESHOLDS.HYBRID_BURST_PEAK_TO_AVG_RATIO;

    if (isBursty || exceedsNode) {
      deploymentModel = "Hybrid";
      triggeredRules.push("D1");
      reasons.push(
        `Data stays on campus while traffic peaks (${elasticity.peakRps} req/s, ${elasticity.peakToAvgRatio}x ratio) burst to cloud compute.`
      );
    } else {
      deploymentModel = "Private";
      triggeredRules.push("D2");
      reasons.push(
        `Data stays on campus and steady load (${elasticity.peakRps} req/s) fits dedicated Private hosting (${formatRupees(
          onPremise.totalMonthlyCost
        )}/month baseline).`
      );
    }
  } else if (sharedGovernance) {
    deploymentModel = "Community";
    triggeredRules.push("D3");
    reasons.push(
      `Shared multi-institution governance aligns with a Community cloud pool.`
    );
  } else {
    deploymentModel = "Public";
    triggeredRules.push("D4");
    reasons.push(
      `No campus residency lock allows Public cloud elasticity (${elasticity.idleCapacitySavedPercent}% idle capacity saved) with zero upfront CapEx.`
    );
  }

  return {
    serviceModel,
    deploymentModel,
    reasons,
    triggeredRules,
  };
}
