import { reopenDiscoveryAfterBuildFailure } from "./discovery";
import { generateApplication } from "./generator";
import { extractMemories, recallMemories, rememberAll } from "./memoir";
import { recallPatternsForApp } from "./memory-policy";
import { addEvent, addMemories, getApp, publishSpec, updateApp } from "./store";

export class BuildFailureError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BuildFailureError";
  }
}

async function reopenAfterFailure(id: string, reason: string) {
  const current = await getApp(id);
  if (!current || current.activeVersion > 0) return;

  const discovery = reopenDiscoveryAfterBuildFailure(current.discovery);
  await updateApp(id, (target) => {
    target.status = "interviewing";
    target.discovery = discovery;
    target.questions = discovery.currentQuestions;
  });
  void addEvent(id, "error", reason, "error");
}

function persistMemoriesLater(
  id: string,
  prompt: string,
  requirements: unknown,
  version: number
) {
  void (async () => {
    const extracted = await extractMemories(`${prompt}. ${JSON.stringify(requirements)}`, id);
    void recallMemories(recallPatternsForApp(id));
    await addMemories(id, extracted);
    void rememberAll(extracted, `apps/${id}/v${version}`);
  })();
}

export async function executeBuild(id: string) {
  const app = await getApp(id);
  if (!app) throw new Error("App not found");

  const requirements = app.discovery?.requirements;
  if (!app.discovery?.complete || !requirements) {
    throw new Error("Finish the product interview first — Summon needs a complete picture before building.");
  }

  await updateApp(id, (target) => { target.status = "building"; });

  try {
    const { brief, spec } = await generateApplication(app.prompt, requirements, []);
    const published = await publishSpec(id, brief, spec);
    void addEvent(id, "publishing", "Published to the live native runtime");
    persistMemoriesLater(id, app.prompt, requirements, published?.activeVersion ?? 1);
    return getApp(id);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Generation failed";
    await updateApp(id, (target) => {
      target.status = target.activeVersion ? "ready" : "interviewing";
    });
    if (!app.activeVersion) await reopenAfterFailure(id, message);
    throw new BuildFailureError(message);
  }
}
