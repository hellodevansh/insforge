import { NextResponse } from "next/server";
import { generateApplication } from "@/lib/generator";
import { extractMemories, rememberAll } from "@/lib/memoir";
import { addEvent, addMemories, getApp, getGlobalMemories, publishSpec, updateApp } from "@/lib/store";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const app = await getApp(id);
  if (!app) return NextResponse.json({ error: "App not found" }, { status: 404 });
  const body = await request.json();
  const answers = Array.isArray(body.answers) ? body.answers.join(". ") : String(body.answers ?? "");

  await updateApp(id, (target) => { target.status = "building"; });
  try {
    await addEvent(id, "understanding", "Understood the product's defining moment");

    const extracted = extractMemories(`${app.prompt}. ${answers}`, id);
    const memoryState = await addMemories(id, extracted);
    void rememberAll(extracted, `apps/${id}/v1`);
    await addEvent(id, "memory", `Applied ${memoryState.globalMemories.length} pieces of Product DNA`);

    const globalMemories = await getGlobalMemories();
    await addEvent(id, "designing", "Designed the screens, data, and interactions");
    const { brief, spec } = await generateApplication(app.prompt, answers, globalMemories);
    await addEvent(id, "validating", "Validated the generated native application");
    await publishSpec(id, brief, spec);
    await addEvent(id, "publishing", "Published to the live native runtime");
    return NextResponse.json(await getApp(id));
  } catch (error) {
    await updateApp(id, (target) => { target.status = target.activeVersion ? "ready" : "error"; });
    await addEvent(id, "error", error instanceof Error ? error.message : "Generation failed", "error");
    return NextResponse.json({ error: "Summon could not complete this build." }, { status: 500 });
  }
}
