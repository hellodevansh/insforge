import { NextResponse } from "next/server";
import { createInterview } from "@/lib/generator";
import { createApp, resetDemo } from "@/lib/store";

export async function POST(request: Request) {
  const { prompt } = await request.json();
  if (!prompt || typeof prompt !== "string") {
    return NextResponse.json({ error: "Tell Summon what to create." }, { status: 400 });
  }
  const questions = await createInterview(prompt);
  const app = await createApp(prompt.trim(), questions);
  return NextResponse.json(app);
}

export async function DELETE() {
  await resetDemo();
  return NextResponse.json({ ok: true });
}
