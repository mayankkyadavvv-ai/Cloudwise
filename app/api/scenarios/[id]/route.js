import { NextResponse } from "next/server";
import { DatabaseConfigError, getScenarioById } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_request, context) {
  const { id } = await context.params;

  try {
    const scenario = await getScenarioById(id);
    if (!scenario) {
      return NextResponse.json(
        { error: "Scenario not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ scenario });
  } catch (err) {
    if (err instanceof DatabaseConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    console.error("Database error:", err);
    return NextResponse.json(
      { error: "Database operation failed." },
      { status: 500 }
    );
  }
}
