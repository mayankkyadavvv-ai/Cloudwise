export const TARGET_UTILISATION = 0.7;
export const MIN_INSTANCES = 1;
export const SCALE_UP_DELAY_HOURS = 1;
export const HOURS_PER_MONTH = 720; // 30 days x 24 hours
export const DAYS_PER_MONTH = 30;

export const CLOUD_PROVIDER = "ABES Cloud";

export const CURRENCY = {
  code: "INR",
  symbol: "₹",
  locale: "en-IN",
};

export const IAAS_VM_TIERS = {
  small: {
    id: "small",
    name: "IaaS Small",
    vcpu: 2,
    ramGb: 4,
    hourlyRateInr: 4,
    capacityRps: 100,
  },
  medium: {
    id: "medium",
    name: "IaaS Medium",
    vcpu: 4,
    ramGb: 8,
    hourlyRateInr: 8,
    capacityRps: 200,
  },
  large: {
    id: "large",
    name: "IaaS Large",
    vcpu: 8,
    ramGb: 16,
    hourlyRateInr: 16,
    capacityRps: 400,
  },
};

export const RESERVED_IAAS = {
  name: "Reserved IaaS",
  discountRate: 0.4, // 40% discount on any VM size
  billedHoursPerMonth: HOURS_PER_MONTH,
};

export const PAAS_INSTANCE = {
  name: "PaaS App Instance",
  hourlyRateInr: 6,
  capacityRps: 150,
  scaleStepInstances: 1,
};

export const SAAS_SUBSCRIPTION = {
  name: "SaaS Subscription",
  monthlyRatePerUserInr: 150,
  unlimitedCapacity: true,
  capacityRps: null,
};

export const ON_PREMISE_SERVER = {
  name: "On-premise Server",
  equivalentVmTier: "large",
  vcpu: 8,
  ramGb: 16,
  capacityRps: 400,
  oneTimeHardwareCostInr: 240000,
  amortizationMonths: 36,
  monthlyUpkeepInr: 3000,
};

export const ADDON_RATES = {
  storagePerGbMonthInr: 2,
  dataTransferOutPerGbInr: 5,
};

export const SYSTEM_PARAMS = {
  TARGET_UTILISATION,
  MIN_INSTANCES,
  SCALE_UP_DELAY_HOURS,
  HOURS_PER_MONTH,
  DAYS_PER_MONTH,
};

export const ABES_CLOUD_RATE_CARD = {
  provider: CLOUD_PROVIDER,
  currency: CURRENCY,
  iaas: IAAS_VM_TIERS,
  reservedIaas: RESERVED_IAAS,
  paas: PAAS_INSTANCE,
  saas: SAAS_SUBSCRIPTION,
  onPremise: ON_PREMISE_SERVER,
  addons: ADDON_RATES,
};

const config = {
  ...SYSTEM_PARAMS,
  provider: CLOUD_PROVIDER,
  currency: CURRENCY,
  rateCard: ABES_CLOUD_RATE_CARD,
};

export default config;
