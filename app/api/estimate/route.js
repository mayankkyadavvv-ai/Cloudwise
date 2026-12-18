import { NextResponse } from "next/server";
import { IAAS_VM_TIERS } from "@/lib/config";
import { calculateWorkloadCosts } from "@/lib/calculator";
import { recommendCloudArchitecture } from "@/lib/recommender";

const VALID_VM_SIZES = ["auto", ...Object.keys(IAAS_VM_TIERS)];

/**
 * Validate and normalize POST /api/estimate request body.
 * Returns { errors: string[], data: object | null }.
 */
function validateEstimatePayload(body) {
  const errors = [];

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return {
      errors: ["Request body must be a JSON object."],
      data: null,
    };
  }

  // 1. users
  if (
    typeof body.users !== "number" ||
    !Number.isFinite(body.users) ||
    !Number.isInteger(body.users) ||
    body.users < 1
  ) {
    errors.push("users must be a whole number >= 1.");
  }

  // 2. trafficCurve[24]
  if (!Array.isArray(body.trafficCurve)) {
    errors.push("trafficCurve must be an array of 24 hourly req/s numbers.");
  } else if (body.trafficCurve.length !== 24) {
    errors.push(
      `trafficCurve must contain exactly 24 hourly entries (received ${body.trafficCurve.length}).`
    );
  } else {
    body.trafficCurve.forEach((value, hour) => {
      if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
        errors.push(
          `trafficCurve[${hour}] must be a finite number >= 0.`
        );
      }
    });
  }

  // 3. storageGB
  if (
    typeof body.storageGB !== "number" ||
    !Number.isFinite(body.storageGB) ||
    body.storageGB < 0
  ) {
    errors.push("storageGB must be a finite number >= 0.");
  }

  // 4. dataOutGB
  if (
    typeof body.dataOutGB !== "number" ||
    !Number.isFinite(body.dataOutGB) ||
    body.dataOutGB < 0
  ) {
    errors.push("dataOutGB must be a finite number >= 0.");
  }

  // 5. boolean flags
  if (typeof body.needsOsControl !== "boolean") {
    errors.push("needsOsControl must be a boolean (true or false).");
  }

  if (typeof body.dataOnCampus !== "boolean") {
    errors.push("dataOnCampus must be a boolean (true or false).");
  }

  if (
    body.sharedGovernance !== undefined &&
    typeof body.sharedGovernance !== "boolean"
  ) {
    errors.push("sharedGovernance must be a boolean when provided.");
  }

  // 6. vmSize
  const rawVmSize =
    body.vmSize === undefined ? "auto" : String(body.vmSize).toLowerCase();
  if (!VALID_VM_SIZES.includes(rawVmSize)) {
    errors.push(
      `vmSize must be one of: ${VALID_VM_SIZES.join(", ")}.`
    );
  }

  if (errors.length > 0) {
    return { errors, data: null };
  }

  return {
    errors: [],
    data: {
      users: body.users,
      trafficCurve: body.trafficCurve,
      storageGB: body.storageGB,
      dataOutGB: body.dataOutGB,
      needsOsControl: body.needsOsControl,
      dataOnCampus: body.dataOnCampus,
      sharedGovernance: Boolean(body.sharedGovernance),
      vmSize: rawVmSize,
    },
  };
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: "Invalid JSON payload.",
        details: ["Request body could not be parsed as valid JSON."],
      },
      { status: 400 }
    );
  }

  const { errors, data } = validateEstimatePayload(body);
  if (errors.length > 0) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: errors,
      },
      { status: 400 }
    );
  }

  const costAnalysis = calculateWorkloadCosts(data);
  const recommendation = recommendCloudArchitecture(data, costAnalysis);

  return NextResponse.json(
    {
      input: data,
      costComparison: costAnalysis,
      elasticity: costAnalysis.elasticity,
      recommendation,
    },
    { status: 200 }
  );
}
