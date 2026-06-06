import { NextResponse } from "next/server";
import { startDevinExport } from "@/lib/devin";
import { getApp, updateApp } from "@/lib/store";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const app = await getApp(id);
  if (!app) return NextResponse.json({ error: "App not found" }, { status: 404 });
  const origin = new URL(request.url).origin;
  try {
    const session = await startDevinExport(
      id,
      `${origin}/api/live/${app.sessionKey}`,
      app.memories.map((memory) => memory.content)
    );
    const updated = await updateApp(id, (target) => {
      target.devin = {
        sessionId: session.session_id ?? session.sessionId,
        sessionUrl: session.url ?? session.sessionUrl,
        status: session.status ?? "running",
        structuredOutput: session.structured_output ?? session.structuredOutput
      };
    });
    return NextResponse.json(updated.devin);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to start Devin" }, { status: 502 });
  }
}
