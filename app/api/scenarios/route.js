import { NextResponse } from "next/server";
import { calculateWorkloadCosts } from "@/lib/calculator";
import {
  createScenario,
  DatabaseConfigError,
  listScenarios,
} from "@/lib/db";
import { recommendCloudArchitecture } from "@/lib/recommender";
import { validateWorkloadPayload } from "@/lib/validation";

export const dynamic = "force-dynamic";

function handleDbError(err) {
  if (err instanceof DatabaseConfigError) {
    return NextResponse.json({ error: err.message }, { status: 503 });
  }
  console.error("Database error:", err);
  return NextResponse.json(
    { error: "Database operation failed." },
    { status: 500 }
  );
}

export async function GET() {
  try {
    const scenarios = await listScenarios();
    return NextResponse.json({ scenarios });
  } catch (err) {
    return handleDbError(err);
  }
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name || name.length > 120) {
    return NextResponse.json(
      { error: "Scenario name must be between 1 and 120 characters." },
      { status: 400 }
    );
  }

  const workloadInput = body.workload || body;
  const { errors, data } = validateWorkloadPayload(workloadInput);
  if (errors.length > 0) {
    return NextResponse.json(
      { error: "Validation failed", details: errors },
      { status: 400 }
    );
  }

  // Recompute result on the server so saved scenarios stay consistent with config.js
  const costComparison = calculateWorkloadCosts(data);
  const recommendation = recommendCloudArchitecture(data, costComparison);
  const result = {
    input: data,
    costComparison,
    elasticity: costComparison.elasticity,
    recommendation,
  };

  try {
    const saved = await createScenario({ name, workload: data, result });
    return NextResponse.json(
      {
        id: saved.id,
        name: saved.name,
        created_at: saved.created_at,
        url: `/scenario/${saved.id}`,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleDbError(err);
  }
}
