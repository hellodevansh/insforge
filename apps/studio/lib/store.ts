import { promises as fs } from "node:fs";
import path from "node:path";
import type { AppAction, AppSpec, ExtractedMemory, ProductBrief } from "@summon/contracts";
import { enqueueStateMirror } from "./insforge";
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

export async function createApp(prompt: string, questions: string[]) {
  const state = await readState();
  const now = new Date().toISOString();
  const app: SummonApp = {
    id: crypto.randomUUID(),
    sessionKey: "stage",
    prompt,
    name: "Untitled idea",
    status: "interviewing",
    questions,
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
    if (nextVersion === 1) {
      app.records = Object.entries(spec.seedData).flatMap(([collection, records]) =>
        records.map((data) => ({
          id: String(data.id ?? crypto.randomUUID()),
          collection,
          data: { ...data }
        }))
      );
    }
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
    if (memory.path.startsWith("preferences.")) apply(state.globalMemories);
  }
  await writeState(state);
  return { appMemories: app.memories, globalMemories: state.globalMemories };
}

export async function getGlobalMemories() {
  return (await readState()).globalMemories;
}

export async function runAction(id: string, action: AppAction, payload: Record<string, unknown> = {}) {
  return updateApp(id, (app) => {
    if (!action.collection) return;
    if (action.type === "createRecord") {
      app.records.push({
        id: crypto.randomUUID(),
        collection: action.collection,
        data: { ...payload }
      });
      return;
    }
    const recordId = String(payload.recordId ?? "");
    const record = app.records.find((item) => item.id === recordId && item.collection === action.collection);
    if (!record) return;
    if (action.type === "deleteRecord") {
      app.records = app.records.filter((item) => item !== record);
    } else if (action.type === "toggleField" && action.field) {
      record.data[action.field] = !record.data[action.field];
    } else if (action.type === "incrementField" && action.field) {
      record.data[action.field] = Number(record.data[action.field] ?? 0) + Number(action.value ?? 1);
    } else if (action.type === "updateRecord") {
      record.data = { ...record.data, ...payload };
    }
  });
}

export async function resetDemo() {
  await writeState(structuredClone(emptyState));
}
