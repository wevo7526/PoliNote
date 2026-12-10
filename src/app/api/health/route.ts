import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/db";
import { validateStartupEnv } from "@/lib/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export type PublicHealthStatus = "ok" | "degraded";

export type PublicHealthResponse = {
  status: PublicHealthStatus;
};

/**
 * Public health is intentionally coarse: overall ok/degraded only.
 * Per-provider configuration, key presence, and probe details stay off this response.
 */
export async function GET(): Promise<NextResponse<PublicHealthResponse>> {
  const envSummary = validateStartupEnv();
  const dbHealth = await checkDatabaseHealth();
  const critical = envSummary.warnings.some((w) => w.severity === "critical");
  const status: PublicHealthStatus =
    envSummary.valid && dbHealth.reachable && !critical ? "ok" : "degraded";

  return NextResponse.json({ status });
}
