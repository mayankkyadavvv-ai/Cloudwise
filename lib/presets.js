/**
 * Built-in 24-hour workload presets for quick testing and demonstrations.
 */
export const WORKLOAD_PRESETS = [
  {
    id: "college-erp",
    name: "College ERP",
    description:
      "Campus portal with strong 9 AM–4 PM class peaks and on-campus student data residency.",
    payload: {
      users: 1200,
      storageGB: 250,
      dataOutGB: 100,
      needsOsControl: true,
      dataOnCampus: true,
      sharedGovernance: false,
      vmSize: "auto",
      trafficCurve: [
        10, 8, 6, 5, 5, 8, 15, 35, 95, 160, 185, 190, 150, 170, 180, 165, 120,
        75, 45, 30, 22, 18, 14, 12,
      ],
    },
  },
  {
    id: "food-delivery",
    name: "Food Delivery",
    description:
      "Consumer ordering API with sharp lunch (12–2 PM) and dinner (7–10 PM) traffic spikes.",
    payload: {
      users: 5000,
      storageGB: 400,
      dataOutGB: 900,
      needsOsControl: false,
      dataOnCampus: false,
      sharedGovernance: false,
      vmSize: "auto",
      trafficCurve: [
        35, 20, 15, 12, 15, 25, 45, 80, 110, 125, 150, 260, 380, 340, 190, 120,
        115, 145, 280, 440, 460, 390, 210, 90,
      ],
    },
  },
  {
    id: "startup-saas",
    name: "Startup SaaS",
    description:
      "Small 25-user team workload with light daytime demand and minimal operations capacity.",
    payload: {
      users: 25,
      storageGB: 20,
      dataOutGB: 30,
      needsOsControl: false,
      dataOnCampus: false,
      sharedGovernance: false,
      vmSize: "auto",
      trafficCurve: [
        3, 2, 2, 2, 2, 4, 8, 12, 18, 22, 25, 24, 20, 22, 25, 23, 18, 14, 10, 8,
        6, 5, 4, 3,
      ],
    },
  },
];

export const DEFAULT_PRESET = WORKLOAD_PRESETS[0];
