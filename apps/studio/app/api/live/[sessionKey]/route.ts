import { NextResponse } from "next/server";
import { getLiveApp } from "@/lib/store";

export async function GET(_: Request, context: { params: Promise<{ sessionKey: string }> }) {
  const { sessionKey } = await context.params;
  const app = await getLiveApp(sessionKey);
  if (!app) return NextResponse.json({ status: "waiting" });
  const version = app.versions.find((item) => item.version === app.activeVersion);
  return NextResponse.json({
    status: "ready",
    appId: app.id,
    version: app.activeVersion,
    spec: version?.spec,
    records: app.records,
    memories: app.memories
  });
}
