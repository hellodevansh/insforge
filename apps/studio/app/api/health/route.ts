import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    aiGateway: Boolean(process.env.AI_GATEWAY_API_KEY),
    limrun: Boolean(process.env.LIM_API_KEY),
    insforge: Boolean(process.env.INSFORGE_BASE_URL && (process.env.INSFORGE_API_KEY || process.env.INSFORGE_ANON_KEY)),
    devin: Boolean(process.env.DEVIN_API_KEY && process.env.DEVIN_ORG_ID && process.env.DEVIN_REPOSITORY),
    memoir: Boolean(process.env.MEMOIR_STORE)
  });
}
