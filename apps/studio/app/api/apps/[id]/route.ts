import { NextResponse } from "next/server";
import { getApp, getGlobalMemories } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const app = await getApp(id);
  if (!app) return NextResponse.json({ error: "App not found" }, { status: 404 });
  const globalMemories = await getGlobalMemories();
  return NextResponse.json({ ...app, globalMemories });
}
