import { NextResponse } from "next/server";
import { generateApplication } from "@/lib/generator";
import { branchMemoir, extractMemories, rememberAll } from "@/lib/memoir";
import { addEvent, addMemories, getApp, publishSpec, updateApp } from "@/lib/store";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const app = await getApp(id);
  if (!app) return NextResponse.json({ error: "App not found" }, { status: 404 });
  const { request: changeRequest = "" } = await request.json();
  if (!changeRequest) return NextResponse.json({ error: "Describe the change." }, { status: 400 });

  const baseRequirements = app.discovery?.requirements;
  if (!baseRequirements) {
    return NextResponse.json({ error: "This app has no locked requirements to refine against." }, { status: 400 });
  }

  await updateApp(id, (target) => { target.status = "building"; });
  try {
    const branch = `apps/${id}/v${app.activeVersion + 1}`;
    await addEvent(id, "branching", `Refining: ${changeRequest}`);
    void branchMemoir(branch);

    const currentSpec = app.versions.find((version) => version.version === app.activeVersion)?.spec;
    if (!currentSpec) {
      return NextResponse.json({ error: "No active spec to transform." }, { status: 400 });
    }

    const requirements = {
      ...baseRequirements,
      successCriteria: `${baseRequirements.successCriteria} Latest change: ${changeRequest}`
    };

    const { brief, spec } = await generateApplication(app.prompt, requirements, [], {
      priorSpec: currentSpec,
      mode: "refine",
      changeRequest
    });
    const published = await publishSpec(id, brief, spec, changeRequest);
    await addEvent(id, "published", `Version ${published.activeVersion} is live on the phone`);

    void (async () => {
      const extracted = await extractMemories(changeRequest, id);
      await addMemories(id, extracted);
      void rememberAll(extracted, branch);
    })();

    return NextResponse.json(await getApp(id));
  } catch (error) {
    await updateApp(id, (target) => { target.status = target.activeVersion ? "ready" : "error"; });
    const message = error instanceof Error ? error.message : "Refinement failed";
    await addEvent(id, "error", message, "error");
    const current = await getApp(id);
    return NextResponse.json(
      { ...current, buildError: message },
      { status: 422 }
    );
  }
}
