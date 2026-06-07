const baseUrl = "https://api.devin.ai/v3";

type DevinSessionResponse = {
  session_id?: string;
  sessionId?: string;
  url?: string;
  sessionUrl?: string;
  status?: string;
  status_detail?: string;
  structured_output?: Record<string, unknown>;
  structuredOutput?: Record<string, unknown>;
  pull_request_url?: string;
};

export type DevinProgress = {
  sessionId: string;
  sessionUrl?: string;
  status: string;
  statusDetail?: string;
  pullRequestUrl?: string;
  structuredOutput?: Record<string, unknown>;
  steps: Array<{ label: string; state: "done" | "active" | "pending" }>;
};

function progressFromSession(session: DevinSessionResponse): DevinProgress["steps"] {
  const detail = String(session.status_detail ?? session.structured_output?.summary ?? "").toLowerCase();
  const status = String(session.status ?? "running").toLowerCase();
  const done = status === "exit" || status === "finished" || status === "completed";
  const testing = /test|typecheck|lint/.test(detail);
  const limrun = /limrun|iphone|verify/.test(detail);
  const pr = Boolean(session.pull_request_url ?? session.structured_output?.pullRequestUrl);

  return [
    { label: "Repository prepared", state: done || testing || limrun || pr ? "done" : "active" },
    { label: "Screens implemented", state: done || testing || limrun || pr ? "done" : detail ? "active" : "pending" },
    { label: "Testing primary workflow", state: done || limrun || pr ? "done" : testing ? "active" : "pending" },
    { label: "Verifying on iPhone", state: done || pr ? "done" : limrun ? "active" : "pending" },
    { label: "Opening pull request", state: pr || done ? "done" : status === "running" ? "active" : "pending" }
  ];
}

export function normalizeDevinSession(session: DevinSessionResponse): DevinProgress {
  const sessionId = session.session_id ?? session.sessionId ?? "unknown";
  const structured = session.structured_output ?? session.structuredOutput;
  return {
    sessionId,
    sessionUrl: session.url ?? session.sessionUrl,
    status: session.status ?? "running",
    statusDetail: session.status_detail,
    pullRequestUrl: session.pull_request_url ?? (structured?.pullRequestUrl as string | undefined),
    structuredOutput: structured,
    steps: progressFromSession(session)
  };
}

export async function startDevinExport(appId: string, specUrl: string, memorySummary: string[]): Promise<DevinProgress> {
  if (!process.env.DEVIN_API_KEY || !process.env.DEVIN_ORG_ID || !process.env.DEVIN_REPOSITORY) {
    return normalizeDevinSession({
      status: "demo",
      session_id: `demo-${appId}`,
      url: "https://app.devin.ai/",
      structured_output: {
        status: "queued",
        summary: "Add DEVIN_ORG_ID to start permanent source generation."
      }
    });
  }
  const secretIds = (process.env.DEVIN_SECRET_IDS ?? "").split(",").filter(Boolean);
  const body = {
    prompt: `Use the Summon Exporter playbook to convert app ID ${appId} into a standalone React Native application. Read the validated AppSpec from ${specUrl}. Product DNA: ${memorySummary.join("; ") || "none"}. Copy apps/export-template into generated/<app-slug>/, implement real screens and behavior, run typecheck and tests, verify with Limrun when available, and open a pull request.`,
    devin_mode: "fast",
    repos: [process.env.DEVIN_REPOSITORY],
    playbook_id: process.env.DEVIN_PLAYBOOK_ID || undefined,
    secret_ids: secretIds.length ? secretIds : undefined,
    max_acu_limit: 5,
    tags: ["summon-export", appId],
    structured_output_required: true,
    structured_output_schema: {
      type: "object",
      properties: {
        status: { type: "string" },
        appPath: { type: "string" },
        testsPassed: { type: "boolean" },
        limrunVerified: { type: "boolean" },
        pullRequestUrl: { type: "string" },
        summary: { type: "string" }
      },
      required: ["status", "testsPassed", "limrunVerified", "summary"]
    }
  };
  const response = await fetch(`${baseUrl}/organizations/${process.env.DEVIN_ORG_ID}/sessions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.DEVIN_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });
  if (!response.ok) throw new Error(`Devin returned ${response.status}: ${await response.text()}`);
  const session = await response.json() as DevinSessionResponse;
  return normalizeDevinSession(session);
}

export async function getDevinSession(sessionId: string) {
  if (!process.env.DEVIN_API_KEY || !process.env.DEVIN_ORG_ID || sessionId.startsWith("demo-")) {
    return normalizeDevinSession({
      status: "running",
      status_detail: "working",
      session_id: sessionId,
      sessionUrl: "https://app.devin.ai/"
    });
  }
  const response = await fetch(`${baseUrl}/organizations/${process.env.DEVIN_ORG_ID}/sessions/${sessionId}`, {
    headers: { Authorization: `Bearer ${process.env.DEVIN_API_KEY}` },
    cache: "no-store"
  });
  if (!response.ok) throw new Error(`Devin returned ${response.status}`);
  return normalizeDevinSession(await response.json() as DevinSessionResponse);
}
