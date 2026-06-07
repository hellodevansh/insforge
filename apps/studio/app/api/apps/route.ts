import { NextResponse } from "next/server";
import { executeBuild } from "@/lib/build-app";
import { startDiscovery } from "@/lib/discovery";
import { createApp, getApp, resetDemo } from "@/lib/store";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(request: Request) {
  const { prompt } = await request.json();
  if (!prompt || typeof prompt !== "string") {
    return NextResponse.json({ error: "Tell Summon what to create." }, { status: 400 });
  }
  const discovery = await startDiscovery(prompt.trim());
  const app = await createApp(prompt.trim(), discovery);
  if (discovery.complete) {
    try {
      const built = await executeBuild(app.id);
      return NextResponse.json(built);
    } catch (error) {
      const current = await getApp(app.id);
      return NextResponse.json(
        {
          ...current,
          buildError: error instanceof Error ? error.message : "Summon could not complete this build."
        },
        { status: 422 }
      );
    }
  }
  return NextResponse.json(app);
}

export async function DELETE() {
  await resetDemo();
  return NextResponse.json({ ok: true });
}
