import { NextResponse } from "next/server";
import { createLimrunSession } from "@/lib/limrun";

export async function POST() {
  try {
    return NextResponse.json(await createLimrunSession());
  } catch (error) {
    return NextResponse.json({
      mode: "demo",
      error: error instanceof Error ? error.message : "Unable to start Limrun"
    });
  }
}
