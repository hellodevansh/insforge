import { createClient } from "@insforge/sdk";
import type { AppSpec } from "@summon/contracts";

export function insforgeClient() {
  const baseUrl = process.env.EXPO_PUBLIC_INSFORGE_URL ?? process.env.INSFORGE_BASE_URL;
  const anonKey = process.env.EXPO_PUBLIC_INSFORGE_ANON_KEY ?? process.env.INSFORGE_ANON_KEY;
  if (!baseUrl || !anonKey) return undefined;
  return createClient({ baseUrl, anonKey });
}

export async function loadRecords(appId: string, collection: string) {
  const client = insforgeClient();
  if (!client) return [];
  const { data } = await client.database.from("app_records").select("id,collection,data").eq("app_id", appId).eq("collection", collection);
  return data ?? [];
}

export async function saveRecord(appId: string, collection: string, data: Record<string, unknown>) {
  const client = insforgeClient();
  if (!client) return;
  await client.database.from("app_records").insert([{ app_id: appId, collection, data }]);
}

export type LoadedApp = {
  spec: AppSpec;
  appId: string;
};

export async function loadAppSpec(specUrl: string): Promise<LoadedApp> {
  const response = await fetch(specUrl);
  const payload = await response.json() as { app?: { id: string; spec?: AppSpec }; spec?: AppSpec; id?: string };
  const spec = payload.app?.spec ?? payload.spec;
  const appId = payload.app?.id ?? payload.id ?? "unknown";
  if (!spec) throw new Error("AppSpec missing from spec URL");
  return { spec, appId };
}
