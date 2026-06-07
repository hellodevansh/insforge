import { NextResponse } from "next/server";
import { executeBuild } from "@/lib/build-app";
import { getApp, updateApp } from "@/lib/store";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const app = await getApp(id);
  if (!app) return NextResponse.json({ error: "App not found" }, { status: 404 });

  const requirements = app.discovery?.requirements;
  if (!app.discovery?.complete || !requirements) {
    return NextResponse.json(
      { error: "Finish the product interview first — Summon needs a complete picture before building." },
      { status: 400 }
    );
  }

  try {
    const built = await executeBuild(id);
    return NextResponse.json(built);
  } catch (error) {
    await updateApp(id, (target) => { target.status = target.activeVersion ? "ready" : "interviewing"; });
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Summon could not complete this build." },
      { status: 500 }
    );
  }
}
