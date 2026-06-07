/**
 * End-to-end flow test against running studio (http://localhost:3000).
 * Usage: node scripts/e2e-flow.mjs
 */
const BASE = process.env.STUDIO_URL ?? "http://127.0.0.1:3000";
const PROMPT =
  "Our friend group of six keeps losing track of who chose dinner. Record who picked last and show whose turn it is next.";

function log(step, detail) {
  console.log(`[${step}] ${detail}`);
}

async function json(method, path, body) {
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`${method} ${path} → ${response.status} non-JSON: ${text.slice(0, 120)}`);
  }
  return { ok: response.ok, status: response.status, data };
}

async function main() {
  const health = await json("GET", "/api/health");
  if (!health.ok) throw new Error("Health check failed");
  log("health", JSON.stringify(health.data));

  const t0 = Date.now();
  const create = await json("POST", "/api/apps", { prompt: PROMPT });
  if (!create.ok || !create.data.id) throw new Error(`Create failed: ${JSON.stringify(create.data)}`);
  log("create", `${Date.now() - t0}ms status=${create.data.status} questions=${create.data.questions?.length ?? 0}`);

  const appId = create.data.id;

  if (create.data.status === "interviewing" && create.data.questions?.length) {
    const t1 = Date.now();
    const discover = await json("POST", `/api/apps/${appId}/discover`, {
      answer:
        "Six people. Log each dinner pick with date and restaurant. Main screen shows current picker and rotation order."
    });
    if (discover.data.buildError) throw new Error(`Build failed: ${discover.data.buildError}`);
    if (discover.data.error && !discover.data.versions?.length) {
      throw new Error(`Discover failed: ${discover.data.error}`);
    }
    log("discover", `${Date.now() - t1}ms status=${discover.data.status} versions=${discover.data.versions?.length ?? 0}`);
  }

  let app = create.data;
  if (app.status !== "ready") {
    const poll = await json("GET", `/api/apps/${appId}`);
    app = poll.data;
  }

  if (app.status !== "ready" || !app.versions?.length) {
    throw new Error(`App not ready: status=${app.status} versions=${app.versions?.length ?? 0}`);
  }

  const name = app.versions[app.activeVersion - 1]?.spec?.metadata?.name ?? app.name;
  log("ready", `name="${name}" version=${app.activeVersion} total=${Date.now() - t0}ms`);

  const t2 = Date.now();
  const refine = await json("POST", `/api/apps/${appId}/refine`, {
    request: "Add a note field for where we ate"
  });
  if (refine.data.buildError) throw new Error(`Refine failed: ${refine.data.buildError}`);
  if (!refine.ok && (refine.data.activeVersion ?? 0) < 2) {
    throw new Error(`Refine error: ${JSON.stringify(refine.data)}`);
  }
  log("refine", `${Date.now() - t2}ms version=${refine.data.activeVersion}`);

  if ((refine.data.activeVersion ?? 0) < 2) {
    throw new Error(`Expected version 2, got ${refine.data.activeVersion}`);
  }

  console.log("\nPASS e2e flow");
}

main().catch((error) => {
  console.error("\nFAIL", error.message ?? error);
  process.exit(1);
});
