import { NextResponse } from "next/server";
import { getApp } from "@/lib/store";

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const app = await getApp(id);
  return app
    ? NextResponse.json(app)
    : NextResponse.json({ error: "App not found" }, { status: 404 });
}
