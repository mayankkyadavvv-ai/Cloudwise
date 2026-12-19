import { NextResponse } from "next/server";
import { calculateWorkloadCosts } from "@/lib/calculator";
import { recommendCloudArchitecture } from "@/lib/recommender";
import { validateWorkloadPayload } from "@/lib/validation";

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

  const { errors, data } = validateWorkloadPayload(body);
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
