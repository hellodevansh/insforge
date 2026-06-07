import { NextResponse } from "next/server";
import { executeBuild } from "@/lib/build-app";
import { continueDiscovery, emptyDiscovery } from "@/lib/discovery";
import { getApp, updateApp } from "@/lib/store";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const app = await getApp(id);
  if (!app) return NextResponse.json({ error: "App not found" }, { status: 404 });
  if (app.status !== "interviewing") {
    return NextResponse.json({ error: "Discovery is already complete." }, { status: 400 });
  }

  const body = await request.json();
  const answer = String(body.answer ?? "").trim();
  if (!answer) return NextResponse.json({ error: "Answer the questions to continue." }, { status: 400 });

  try {
    const prior = app.discovery ?? emptyDiscovery();
    const discovery = await continueDiscovery(app.prompt, prior, answer);

    await updateApp(id, (target) => {
      target.discovery = discovery;
      target.questions = discovery.currentQuestions;
      if (discovery.complete && discovery.summary) target.name = discovery.summary.slice(0, 40);
    });

    if (discovery.complete) {
      try {
        const built = await executeBuild(id);
        return NextResponse.json(built);
      } catch (error) {
        const current = await getApp(id);
        return NextResponse.json(
          {
            ...current,
            buildError: error instanceof Error ? error.message : "Summon could not complete this build."
          },
          { status: 422 }
        );
      }
    }

    return NextResponse.json(await getApp(id));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Discovery failed." },
      { status: 500 }
    );
  }
}
