import { NextResponse } from "next/server";
import { IAAS_VM_TIERS } from "@/lib/config";
import { calculateWorkloadCosts } from "@/lib/calculator";
import { recommendCloudArchitecture } from "@/lib/recommender";

const VALID_VM_SIZES = ["auto", ...Object.keys(IAAS_VM_TIERS)];

function validateBody(body) {
  const errors = [];

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { errors: ["Request body must be a JSON object."], data: null };
  }

  if (
    typeof body.users !== "number" ||
    !Number.isInteger(body.users) ||
    body.users < 1
  ) {
    errors.push("users must be a whole number >= 1.");
  }

  if (!Array.isArray(body.trafficCurve) || body.trafficCurve.length !== 24) {
    errors.push("trafficCurve must be an array of 24 hourly req/s numbers.");
  } else {
    body.trafficCurve.forEach((val, hour) => {
      if (typeof val !== "number" || !Number.isFinite(val) || val < 0) {
        errors.push(`trafficCurve[${hour}] must be a number >= 0.`);
      }
    });
  }

  if (
    typeof body.storageGB !== "number" ||
    !Number.isFinite(body.storageGB) ||
    body.storageGB < 0
  ) {
    errors.push("storageGB must be a number >= 0.");
  }

  if (
    typeof body.dataOutGB !== "number" ||
    !Number.isFinite(body.dataOutGB) ||
    body.dataOutGB < 0
  ) {
    errors.push("dataOutGB must be a number >= 0.");
  }

  if (typeof body.needsOsControl !== "boolean") {
    errors.push("needsOsControl must be a boolean.");
  }

  if (typeof body.dataOnCampus !== "boolean") {
    errors.push("dataOnCampus must be a boolean.");
  }

  const vmSize =
    body.vmSize === undefined ? "auto" : String(body.vmSize).toLowerCase();
  if (!VALID_VM_SIZES.includes(vmSize)) {
    errors.push(`vmSize must be one of: ${VALID_VM_SIZES.join(", ")}.`);
  }

  if (errors.length > 0) return { errors, data: null };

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
      vmSize,
    },
  };
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body", details: ["Could not parse JSON."] },
      { status: 400 }
    );
  }

  const { errors, data } = validateBody(body);
  if (errors.length > 0) {
    return NextResponse.json(
      { error: "Validation failed", details: errors },
      { status: 400 }
    );
  }

  const costComparison = calculateWorkloadCosts(data);
  const recommendation = recommendCloudArchitecture(data, costComparison);

  return NextResponse.json({
    input: data,
    costComparison,
    elasticity: costComparison.elasticity,
    recommendation,
  });
}
