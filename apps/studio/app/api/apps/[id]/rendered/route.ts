import { NextResponse } from "next/server";
import { startDevinExport } from "@/lib/devin";
import { addEvent, getApp, updateApp } from "@/lib/store";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const app = await getApp(id);
  if (!app) return NextResponse.json({ error: "App not found" }, { status: 404 });
  const { version } = await request.json();
  const renderedVersion = Number(version);
  if (!Number.isFinite(renderedVersion)) {
    return NextResponse.json({ error: "A valid version is required" }, { status: 400 });
  }
  if (app.renderedVersion === renderedVersion) {
    return NextResponse.json({ ok: true, duplicate: true });
  }
  await updateApp(id, (target) => { target.renderedVersion = renderedVersion; });
  await addEvent(id, "verified", `Verified version ${renderedVersion} on the native runtime`);
  if (!app.devin && process.env.DEVIN_API_KEY && process.env.DEVIN_ORG_ID && process.env.DEVIN_REPOSITORY) {
    const origin = new URL(request.url).origin;
    void startDevinExport(id, `${origin}/api/live/${app.sessionKey}`, app.memories.map((memory) => memory.content))
      .then((session) => updateApp(id, (target) => {
        target.devin = {
          sessionId: session.sessionId,
          sessionUrl: session.sessionUrl,
          status: session.status,
          pullRequestUrl: session.pullRequestUrl,
          structuredOutput: session.structuredOutput
        };
      }))
      .then(() => addEvent(id, "export", "Devin started permanent source generation"))
      .catch(() => undefined);
  }
  return NextResponse.json({ ok: true });
}
