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

  try {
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
      await insforge.database.from("apps").insert([{ ...row, created_at: app.createdAt }]);
    }

    for (const version of app.versions) {
      const versionRow = {
        app_id: app.id,
        version: version.version,
        spec: version.spec,
        change_request: version.changeRequest ?? null
      };
      const existingVersion = await insforge.database.from("app_versions").select("id").eq("app_id", app.id).eq("version", version.version).maybeSingle();
      if (existingVersion.data) {
        await insforge.database.from("app_versions").update(versionRow).eq("app_id", app.id).eq("version", version.version);
      } else {
        await insforge.database.from("app_versions").insert([versionRow]);
      }
    }

    for (const record of app.records) {
      const recordRow = {
        id: record.id,
        app_id: app.id,
        collection: record.collection,
        data: record.data,
        updated_at: app.updatedAt
      };
      const existingRecord = await insforge.database.from("app_records").select("id").eq("id", record.id).maybeSingle();
      if (existingRecord.data) {
        await insforge.database.from("app_records").update(recordRow).eq("id", record.id);
      } else {
        await insforge.database.from("app_records").insert([recordRow]);
      }
    }

    for (const event of app.events.slice(-12)) {
      await insforge.database.from("build_events").insert([{
        app_id: app.id,
        phase: event.phase,
        status: event.status,
        message: event.message,
        metadata: { id: event.id, created_at: event.createdAt }
      }]);
    }

    if (app.devin?.sessionId) {
      const exportRow = {
        app_id: app.id,
        devin_session_id: app.devin.sessionId,
        devin_session_url: app.devin.sessionUrl ?? null,
        status: app.devin.status,
        structured_output: app.devin.structuredOutput ?? null,
        pull_request_url: app.devin.pullRequestUrl ?? null,
        updated_at: app.updatedAt
      };
      const existingExport = await insforge.database.from("devin_exports").select("id").eq("app_id", app.id).maybeSingle();
      if (existingExport.data) {
        await insforge.database.from("devin_exports").update(exportRow).eq("app_id", app.id);
      } else {
        await insforge.database.from("devin_exports").insert([exportRow]);
      }
    }
  } catch {
    // InsForge mirror is best-effort and must not block Studio.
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
