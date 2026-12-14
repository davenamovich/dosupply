import { NextResponse } from "next/server";
import { COMPANY_PRESETS, serverCompany } from "@/lib/company";

export const dynamic = "force-dynamic";

/**
 * GET /api/company — the deployment's default company profile (from
 * COMPANY_* env vars, or the DO Supply example preset when none are set)
 * plus the built-in presets the in-app switcher offers. Profiles contain
 * only public marketing facts, never keys.
 */
export async function GET() {
  return NextResponse.json({
    company: serverCompany(),
    presets: COMPANY_PRESETS,
  });
}
