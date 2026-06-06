import { createAdminClient, createClient } from "@insforge/sdk";
import type { StoreState, SummonApp } from "./types";

function client() {
  if (!process.env.INSFORGE_BASE_URL) return undefined;
  if (process.env.INSFORGE_API_KEY) {
    return createAdminClient({
      baseUrl: process.env.INSFORGE_BASE_URL,
      apiKey: process.env.INSFORGE_API_KEY
    });
  }
  if (!process.env.INSFORGE_ANON_KEY) return undefined;
  return createClient({
    baseUrl: process.env.INSFORGE_BASE_URL,
    anonKey: process.env.INSFORGE_ANON_KEY
  });
}

async function mirrorApp(app: SummonApp) {
  const insforge = client();
  if (!insforge) return;
  const snapshot = {
    questions: app.questions,
    versions: app.versions,
    records: app.records,
    events: app.events,
    memories: app.memories,
    renderedVersion: app.renderedVersion,
    devin: app.devin
  };
  const row = {
    id: app.id,
    session_key: app.sessionKey,
    prompt: app.prompt,
    name: app.name,
    status: app.status,
    brief: { product: app.brief, snapshot },
    active_version: app.activeVersion,
    updated_at: app.updatedAt
  };
  const existing = await insforge.database.from("apps").select("id").eq("id", app.id).maybeSingle();
  if (existing.data) {
    await insforge.database.from("apps").update(row).eq("id", app.id);
  } else {
    await insforge.database.from("apps").insert({ ...row, created_at: app.createdAt });
  }
}

export async function mirrorStateToInsForge(state: StoreState) {
  if (!client()) return;
  await Promise.allSettled(state.apps.map(mirrorApp));
}

let mirrorQueue = Promise.resolve();

export function enqueueStateMirror(state: StoreState) {
  const snapshot = structuredClone(state);
  mirrorQueue = mirrorQueue
    .then(() => mirrorStateToInsForge(snapshot))
    .catch(() => undefined);
  return mirrorQueue;
}
