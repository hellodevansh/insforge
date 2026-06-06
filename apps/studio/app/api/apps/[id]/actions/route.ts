import { NextResponse } from "next/server";
import { actionSchema } from "@summon/contracts";
import { getApp, runAction } from "@/lib/store";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const app = await getApp(id);
  if (!app) return NextResponse.json({ error: "App not found" }, { status: 404 });
  const body = await request.json();
  const action = actionSchema.safeParse(body.action);
  if (!action.success) return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  const updated = await runAction(id, action.data, body.payload);
  return NextResponse.json({ records: updated.records });
}
