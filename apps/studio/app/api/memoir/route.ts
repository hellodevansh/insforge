import { NextResponse } from "next/server";
import { resetMemoirStore } from "@/lib/memoir";
import { clearProductDna } from "@/lib/store";

export async function DELETE() {
  try {
    await resetMemoirStore();
    await clearProductDna();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not reset Memoir memory." },
      { status: 500 }
    );
  }
}
