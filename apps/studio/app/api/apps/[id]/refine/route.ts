import { NextResponse } from "next/server";
import { generateApplication } from "@/lib/generator";
import { extractMemories, rememberAll } from "@/lib/memoir";
import { addEvent, addMemories, getApp, getGlobalMemories, publishSpec, updateApp } from "@/lib/store";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const app = await getApp(id);
  if (!app) return NextResponse.json({ error: "App not found" }, { status: 404 });
  const { request: changeRequest = "" } = await request.json();
  if (!changeRequest) return NextResponse.json({ error: "Describe the change." }, { status: 400 });

  await updateApp(id, (target) => { target.status = "building"; });
  try {
    await addEvent(id, "branching", `Created a Product DNA branch for “${changeRequest}”`);
    const branch = `apps/${id}/v${app.activeVersion + 1}`;
    const extracted = extractMemories(changeRequest, id);
    await addMemories(id, extracted);
    void rememberAll(extracted, branch);

    const memories = await getGlobalMemories();
    const { brief, spec } = await generateApplication(
      `${app.prompt}. Refine the current product with this request: ${changeRequest}`,
      `Keep the successful product core. Current app: ${app.name}.`,
      memories
    );
    const published = await publishSpec(id, brief, spec, changeRequest);
    await addEvent(id, "published", `Version ${published.activeVersion} is live on the phone`);
    return NextResponse.json(await getApp(id));
  } catch (error) {
    await updateApp(id, (target) => { target.status = target.activeVersion ? "ready" : "error"; });
    await addEvent(id, "error", error instanceof Error ? error.message : "Refinement failed", "error");
    return NextResponse.json({ error: "Summon could not complete this transformation." }, { status: 500 });
  }
}
