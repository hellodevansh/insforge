import { NextResponse } from "next/server";
import { getDevinSession } from "@/lib/devin";

export async function GET(_: Request, context: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await context.params;
  try {
    return NextResponse.json(await getDevinSession(sessionId));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to read Devin session" }, { status: 502 });
  }
}
