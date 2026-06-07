/**
 * Quality E2E — discovery + build + spec utility checks across representative prompts.
 * Usage: node scripts/e2e-quality.mjs
 */
const BASE = process.env.STUDIO_URL ?? "http://127.0.0.1:3000";

function genericAnswer(prompt) {
  const snippet = prompt.trim().slice(0, 100);
  return [
    `Main screen shows a scannable list with the latest status for: ${snippet}.`,
    "Primary action: add a new entry with name, date, status, and any notes that matter.",
    "Users can browse history, mark items done or update status, and see what's next at a glance."
  ].join(" ");
}

const PROMPTS = [
  {
    name: "chore-wheel",
    prompt: "Roommate chore wheel with our actual tasks — not a generic list. Rotate turns, mark done, see what's overdue."
  },
  {
    name: "dinner",
    prompt: "Our friend group of six keeps losing track of who chose dinner. Record who picked last and show whose turn it is next."
  },
  {
    name: "poker",
    prompt: "Home poker game tracker — buy-ins, rebuys, and who owes what at the end of the night, using our house rules."
  },
  {
    name: "wine-cellar",
    prompt: "Track my wine collection with name, vintage, region, rating, and date opened."
  },
  {
    name: "book-club",
    prompt: "Book club app"
  }
];

async function json(method, path, body) {
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await response.json();
  return { ok: response.ok, status: response.status, data };
}

function validateSpec(spec, requirements) {
  const issues = [];
  if (!spec?.screens?.length) issues.push("no screens");
  if (!spec?.collections?.length) issues.push("no collections");
  if (!spec?.actions?.length) issues.push("no actions");

  const screenIds = new Set(spec?.screens?.map((screen) => screen.id) ?? []);
  if (!screenIds.has(spec?.navigation?.initialScreenId)) issues.push("bad initialScreenId");

  const home = spec.screens.find((screen) => screen.id === spec.navigation.initialScreenId) ?? spec.screens[0];
  const useful = new Set(["recordList", "timeline", "form", "stat", "button"]);
  if (!home?.components?.some((component) => useful.has(component.type))) {
    issues.push("home screen not actionable");
  }

  for (const collection of spec.collections ?? []) {
    const wired = spec.screens.some((screen) =>
      screen.components.some(
        (component) =>
          ((component.type === "recordList" || component.type === "timeline") && component.collection === collection.id)
          || (component.type === "form" && component.collection === collection.id)
      )
    );
    if (!wired) issues.push(`collection ${collection.id} not wired`);
  }

  const needsCreate = requirements?.mustHaveActions?.some((action) =>
    /create|add|log|record|submit|mark|pick|enter|save/i.test(action)
  );
  const hasCreate = spec.actions.some((action) => action.type === "createRecord");
  if (needsCreate && !hasCreate) issues.push("missing createRecord");

  for (const screen of spec?.screens ?? []) {
    for (const component of screen.components ?? []) {
      for (const field of ["body", "title", "emptyText", "value"]) {
        const text = component[field];
        if (typeof text === "string" && /\{\{/.test(text)) {
          if (field === "value" && component.type === "stat" && /^\{\{collections\.[^.]+\.count\}\}$/.test(text.trim())) {
            continue;
          }
          issues.push(`binding leak in ${component.id}.${field}`);
        }
      }
    }
  }

  return issues;
}

async function runPrompt(item) {
  const t0 = Date.now();
  const create = await json("POST", "/api/apps", { prompt: item.prompt });
  if (!create.data?.id) throw new Error(`create failed ${JSON.stringify(create.data)}`);

  let app = create.data;
  let discoverCalls = 0;
  const answer = genericAnswer(item.prompt);
  while (app.status === "interviewing" && app.questions?.length) {
    discoverCalls += 1;
    if (discoverCalls > 4) throw new Error("discovery loop exceeded 4 turns");
    const discover = await json("POST", `/api/apps/${app.id}/discover`, { answer });
    if (discover.data.buildError) throw new Error(`build ${discover.data.buildError}`);
    if (discover.data.error && !discover.data.versions?.length) {
      throw new Error(`discover ${discover.data.error}`);
    }
    app = discover.data;
  }

  const deadline = Date.now() + 120_000;
  while (app.status !== "ready" && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 750));
    app = (await json("GET", `/api/apps/${app.id}`)).data;
    if (app.buildError) throw new Error(`build ${app.buildError}`);
  }
  if (app.status !== "ready") throw new Error(`stuck status=${app.status ?? "unknown"}`);

  const spec = app.versions?.find((version) => version.version === app.activeVersion)?.spec;
  const issues = validateSpec(spec, app.discovery?.requirements);
  if (issues.length) throw new Error(`spec issues: ${issues.join(", ")}`);

  const formAction = spec.actions.find((action) => action.type === "createRecord");
  if (formAction) {
    const payload = {};
    const collection = spec.collections.find((entry) => entry.id === formAction.collection);
    for (const field of collection?.fields ?? []) {
      payload[field.id] = field.type === "number" ? 20 : field.type === "boolean" ? true : "Test";
    }
    const actionRes = await json("POST", `/api/apps/${app.id}/actions`, {
      action: formAction,
      payload
    });
    if (!actionRes.ok || !actionRes.data.records?.length) {
      throw new Error("createRecord action failed");
    }
  }

  const ms = Date.now() - t0;
  console.log(`  ✓ ${item.name} — "${spec.metadata.name}" (${discoverCalls} discover turns, ${ms}ms)`);
  return { name: item.name, ms };
}

async function main() {
  console.log("Quality E2E\n");
  const health = await json("GET", "/api/health");
  if (!health.ok) throw new Error("Health check failed");

  const results = [];
  for (const item of PROMPTS) {
    try {
      results.push(await runPrompt(item));
    } catch (error) {
      console.error(`  ✗ ${item.name}: ${error.message}`);
      process.exitCode = 1;
    }
  }

  if (!process.exitCode) {
    const total = results.reduce((sum, result) => sum + result.ms, 0);
    console.log(`\nPASS ${results.length} quality prompts (${Math.round(total / 1000)}s total)`);
  }
}

main().catch((error) => {
  console.error("FAIL", error.message);
  process.exit(1);
});
