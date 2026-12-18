import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Health check endpoint used for grading and deployment verification.
 * Returns HTTP 200 with student roll number, problem number, and short commit SHA.
 */
export async function GET() {
  return NextResponse.json(
    {
      roll_no: "2500320100705",
      problem: 2,
      commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || "local-dev",
    },
    { status: 200 }
  );
}
