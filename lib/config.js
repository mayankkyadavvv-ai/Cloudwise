/**
 * Centralized system parameters and "ABES Cloud" rate card for CloudWise.
 * Keeping all constants in one module avoids scattered magic numbers and
 * makes cost assumptions easy to audit and explain.
 */

export const TARGET_UTILISATION = 0.70;
export const MIN_INSTANCES = 1;
export const SCALE_UP_DELAY_HOURS = 1;
export const HOURS_PER_MONTH = 720; // 30 days x 24 hours
export const DAYS_PER_MONTH = 30;

export const CLOUD_PROVIDER = "ABES Cloud";

export const CURRENCY = Object.freeze({
  code: "INR",
  symbol: "₹",
  locale: "en-IN",
});

export const IAAS_VM_TIERS = Object.freeze({
  small: Object.freeze({
    id: "small",
    name: "IaaS Small",
    vcpu: 2,
    ramGb: 4,
    hourlyRateInr: 4,
    capacityRps: 100,
  }),
  medium: Object.freeze({
    id: "medium",
    name: "IaaS Medium",
    vcpu: 4,
    ramGb: 8,
    hourlyRateInr: 8,
    capacityRps: 200,
  }),
  large: Object.freeze({
    id: "large",
    name: "IaaS Large",
    vcpu: 8,
    ramGb: 16,
    hourlyRateInr: 16,
    capacityRps: 400,
  }),
});

export const RESERVED_IAAS = Object.freeze({
  name: "Reserved IaaS",
  discountRate: 0.40, // 40% discount on any VM size
  billedHoursPerMonth: HOURS_PER_MONTH,
});

export const PAAS_INSTANCE = Object.freeze({
  name: "PaaS App Instance",
  hourlyRateInr: 6,
  capacityRps: 150,
  scaleStepInstances: 1, // Scales 1 instance at a time
});

export const SAAS_SUBSCRIPTION = Object.freeze({
  name: "SaaS Subscription",
  monthlyRatePerUserInr: 150,
  unlimitedCapacity: true,
  capacityRps: null,
});

export const ON_PREMISE_SERVER = Object.freeze({
  name: "On-premise Server",
  equivalentVmTier: IAAS_VM_TIERS.large.id,
  vcpu: IAAS_VM_TIERS.large.vcpu,
  ramGb: IAAS_VM_TIERS.large.ramGb,
  capacityRps: IAAS_VM_TIERS.large.capacityRps, // 400 req/s (= VM Large)
  oneTimeHardwareCostInr: 240000, // ₹2,40,000 one-time CapEx
  amortizationMonths: 36,
  monthlyUpkeepInr: 3000, // ₹3,000/month power & upkeep
});

export const ADDON_RATES = Object.freeze({
  storagePerGbMonthInr: 2, // ₹2/GB-month
  dataTransferOutPerGbInr: 5, // ₹5/GB
});

export const SYSTEM_PARAMS = Object.freeze({
  TARGET_UTILISATION,
  MIN_INSTANCES,
  SCALE_UP_DELAY_HOURS,
  HOURS_PER_MONTH,
  DAYS_PER_MONTH,
});

export const ABES_CLOUD_RATE_CARD = Object.freeze({
  provider: CLOUD_PROVIDER,
  currency: CURRENCY,
  iaas: IAAS_VM_TIERS,
  reservedIaas: RESERVED_IAAS,
  paas: PAAS_INSTANCE,
  saas: SAAS_SUBSCRIPTION,
  onPremise: ON_PREMISE_SERVER,
  addons: ADDON_RATES,
});

const config = Object.freeze({
  ...SYSTEM_PARAMS,
  provider: CLOUD_PROVIDER,
  currency: CURRENCY,
  rateCard: ABES_CLOUD_RATE_CARD,
});

export default config;
