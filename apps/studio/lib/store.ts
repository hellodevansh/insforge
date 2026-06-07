import { promises as fs } from "node:fs";
import path from "node:path";
import type { AppAction, AppSpec, ExtractedMemory, ProductBrief } from "@summon/contracts";
import { applyRecordAction } from "@summon/contracts";
import type { DiscoveryState } from "@summon/contracts";
import { enqueueStateMirror } from "./insforge";
import { isEssentialGlobalMemory } from "./memory-policy";
import type { StoreState, SummonApp } from "./types";

const statePath = process.env.SUMMON_DATA_FILE
  ?? path.resolve(process.cwd(), "../../.summon/state.json");

const emptyState: StoreState = { apps: [], globalMemories: [] };
let memoryState: StoreState = structuredClone(emptyState);

async function readState(): Promise<StoreState> {
  try {
    const raw = await fs.readFile(statePath, "utf8");
    memoryState = JSON.parse(raw) as StoreState;
  } catch {
    // Vercel and first-run local environments may not have a writable store.
  }
  return structuredClone(memoryState);
}

async function writeState(state: StoreState) {
  memoryState = structuredClone(state);
  try {
    await fs.mkdir(path.dirname(statePath), { recursive: true });
    await fs.writeFile(statePath, JSON.stringify(state, null, 2));
  } catch {
    // Preserve the in-memory state when filesystem persistence is unavailable.
  }
  void enqueueStateMirror(state);
}

export async function createApp(prompt: string, discovery: DiscoveryState) {
  const state = await readState();
  const now = new Date().toISOString();
  const app: SummonApp = {
    id: crypto.randomUUID(),
    sessionKey: "stage",
    prompt,
    name: discovery.summary?.slice(0, 40) ?? discovery.requirements?.coreJob.slice(0, 40) ?? "Untitled idea",
    status: "interviewing",
    questions: discovery.currentQuestions,
    discovery,
    activeVersion: 0,
    versions: [],
    records: [],
    events: [],
    memories: [],
    createdAt: now,
    updatedAt: now
  };
  state.apps.push(app);
  await writeState(state);
  return app;
}

export async function getApp(id: string) {
  return (await readState()).apps.find((app) => app.id === id);
}

export async function getLiveApp(sessionKey: string) {
  const state = await readState();
  return [...state.apps]
    .reverse()
    .find((app) => app.sessionKey === sessionKey && app.status === "ready");
}

export async function updateApp(id: string, update: (app: SummonApp) => void) {
  const state = await readState();
  const app = state.apps.find((candidate) => candidate.id === id);
  if (!app) throw new Error("App not found");
  update(app);
  app.updatedAt = new Date().toISOString();
  await writeState(state);
  return app;
}

export async function addEvent(id: string, phase: string, message: string, status: "pending" | "active" | "done" | "error" = "done") {
  return updateApp(id, (app) => {
    app.events.push({
      id: crypto.randomUUID(),
      phase,
      status,
      message,
      createdAt: new Date().toISOString()
    });
  });
}

export async function publishSpec(id: string, brief: ProductBrief, spec: AppSpec, changeRequest?: string) {
  return updateApp(id, (app) => {
    const nextVersion = app.activeVersion + 1;
    app.brief = brief;
    app.name = spec.metadata.name;
    app.status = "ready";
    app.activeVersion = nextVersion;
    app.versions.push({ version: nextVersion, spec, changeRequest });
    if (nextVersion === 1) app.records = [];
  });
}

export async function addMemories(id: string, memories: ExtractedMemory[]) {
  const state = await readState();
  const app = state.apps.find((candidate) => candidate.id === id);
  if (!app) throw new Error("App not found");

  for (const memory of memories) {
    const apply = (target: ExtractedMemory[]) => {
      const existing = target.findIndex((item) => item.path === memory.path);
      if (memory.action === "forget") {
        if (existing >= 0) target.splice(existing, 1);
      } else if (existing >= 0) {
        target[existing] = memory;
      } else {
        target.push(memory);
      }
    };
    apply(app.memories);
    if (isEssentialGlobalMemory(memory.path)) apply(state.globalMemories);
  }
  await writeState(state);
  return { appMemories: app.memories, globalMemories: state.globalMemories };
}

export async function getGlobalMemories() {
  const state = await readState();
  const pruned = state.globalMemories.filter((memory) => isEssentialGlobalMemory(memory.path));
  if (pruned.length !== state.globalMemories.length) {
    state.globalMemories = pruned;
    await writeState(state);
  }
  return pruned;
}

export async function runAction(id: string, action: AppAction, payload: Record<string, unknown> = {}) {
  return updateApp(id, (app) => {
    const spec = app.versions.find((version) => version.version === app.activeVersion)?.spec;
    app.records = applyRecordAction(app.records, action, payload, spec);
  });
}

export async function resetDemo() {
  await writeState(structuredClone(emptyState));
}

export async function clearProductDna() {
  const state = await readState();
  state.globalMemories = [];
  for (const app of state.apps) app.memories = [];
  await writeState(state);
  return state;
}
