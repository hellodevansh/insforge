const baseUrl = "https://api.devin.ai/v3";

export async function startDevinExport(appId: string, specUrl: string, memorySummary: string[]) {
  if (!process.env.DEVIN_API_KEY || !process.env.DEVIN_ORG_ID || !process.env.DEVIN_REPOSITORY) {
    return {
      status: "demo",
      sessionId: `demo-${appId}`,
      sessionUrl: "https://app.devin.ai/",
      structuredOutput: {
        status: "queued",
        summary: "Add Devin credentials to start permanent source generation."
      }
    };
  }
  const secretIds = (process.env.DEVIN_SECRET_IDS ?? "").split(",").filter(Boolean);
  const body = {
    prompt: `Convert Summon app ${appId} into a standalone React Native app. Read the validated AppSpec from ${specUrl}. Product DNA: ${memorySummary.join("; ") || "none"}. Copy apps/export-template to generated/, implement real screens and behavior, run typecheck and tests, verify with Limrun when available, and open a pull request.`,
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
  return response.json();
}

export async function getDevinSession(sessionId: string) {
  if (!process.env.DEVIN_API_KEY || !process.env.DEVIN_ORG_ID || sessionId.startsWith("demo-")) {
    return { status: "running", status_detail: "working", session_id: sessionId };
  }
  const response = await fetch(`${baseUrl}/organizations/${process.env.DEVIN_ORG_ID}/sessions/${sessionId}`, {
    headers: { Authorization: `Bearer ${process.env.DEVIN_API_KEY}` },
    cache: "no-store"
  });
  if (!response.ok) throw new Error(`Devin returned ${response.status}`);
  return response.json();
}
