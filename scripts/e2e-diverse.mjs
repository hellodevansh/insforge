/**
 * Diverse-prompt E2E — proves the pipeline works for arbitrary ideas, not demo scripts.
 * Usage: node scripts/e2e-diverse.mjs
 */
const BASE = process.env.STUDIO_URL ?? "http://127.0.0.1:3000";

const PROMPTS = [
  "Track my wine collection with name, vintage, region, rating, and date opened.",
  "Garage sale app — add items with price and category, show running total.",
  "Book club app",
  "I'm a freelancer and need to log hours per client with project name, hours worked, and hourly rate.",
  "Medication reminder for my elderly mom — pill name, time, taken yes/no.",
  "Neighborhood tool lending library — who borrowed what and when it's due back.",
  "Youth soccer coach lineup picker for Saturday games with player positions and subs.",
  "Personal reading list with title, author, pages read, and finished date."
];

function genericAnswer(prompt) {
  const snippet = prompt.trim().slice(0, 100);
  return [
    `Main screen shows a scannable list with the latest status for: ${snippet}.`,
    "Primary action: add a new entry with name, date, status, and any notes that matter.",
    "Users can browse history, mark items done or update status, and see what's next at a glance."
  ].join(" ");
}

async function json(method, path, body) {
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await response.json();
  return { ok: response.ok, status: response.status, data };
}

function validateSpec(spec) {
  const issues = [];
  if (!spec?.screens?.length) issues.push("no screens");
  if (!spec?.collections?.length) issues.push("no collections");
  if (!spec?.actions?.length) issues.push("no actions");

  const home = spec.screens?.find((screen) => screen.id === spec.navigation?.initialScreenId) ?? spec.screens?.[0];
  const useful = new Set(["recordList", "timeline", "form", "stat", "button"]);
  if (!home?.components?.some((component) => useful.has(component.type))) {
    issues.push("home not actionable");
  }

  for (const collection of spec.collections ?? []) {
    const wired = spec.screens.some((screen) =>
      screen.components.some(
        (component) =>
          ((component.type === "recordList" || component.type === "timeline") && component.collection === collection.id)
          || (component.type === "form" && component.collection === collection.id)
      )
    );
    if (!wired) issues.push(`collection ${collection.id} unwired`);
  }

  for (const screen of spec?.screens ?? []) {
    for (const component of screen.components ?? []) {
      for (const field of ["body", "title", "emptyText", "value"]) {
        const text = component[field];
        if (typeof text !== "string" || !/\{\{/.test(text)) continue;
        if (field === "value" && component.type === "stat" && /^\{\{collections\.[^.]+\.count\}\}$/.test(text.trim())) continue;
        issues.push(`binding leak ${component.id}.${field}`);
      }
    }
  }

  return issues;
}

async function runPrompt(prompt, index) {
  const label = prompt.slice(0, 42).replace(/\s+/g, " ");
  const t0 = Date.now();
  const create = await json("POST", "/api/apps", { prompt });
  if (!create.data?.id) throw new Error(`create failed ${JSON.stringify(create.data)}`);

  let app = create.data;
  let turns = 0;
  const answer = genericAnswer(prompt);

  while (app.status === "interviewing" && app.questions?.length) {
    turns += 1;
    if (turns > 4) throw new Error("discovery exceeded 4 turns");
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
  const issues = validateSpec(spec);
  if (issues.length) throw new Error(issues.join(", "));

  const formAction = spec.actions.find((action) => action.type === "createRecord");
  if (formAction) {
    const payload = {};
    const collection = spec.collections.find((entry) => entry.id === formAction.collection);
    for (const field of collection?.fields ?? []) {
      payload[field.id] = field.type === "number" ? 12 : field.type === "boolean" ? true : "Test";
    }
    const actionRes = await json("POST", `/api/apps/${app.id}/actions`, {
      action: formAction,
      payload
    });
    if (!actionRes.ok || !actionRes.data.records?.length) {
      throw new Error("createRecord failed");
    }
  }

  const ms = Date.now() - t0;
  console.log(`  ✓ [${index + 1}] "${spec.metadata.name}" — ${turns} turn(s), ${ms}ms`);
  console.log(`      ${label}${prompt.length > 42 ? "…" : ""}`);
  return ms;
}

async function main() {
  console.log(`Diverse-prompt E2E (${PROMPTS.length} prompts)\n`);
  const health = await json("GET", "/api/health");
  if (!health.ok) throw new Error("Health check failed");

  let total = 0;
  let passed = 0;
  for (let index = 0; index < PROMPTS.length; index += 1) {
    try {
      total += await runPrompt(PROMPTS[index], index);
      passed += 1;
    } catch (error) {
      console.error(`  ✗ [${index + 1}] ${error.message}`);
      console.error(`      ${PROMPTS[index].slice(0, 70)}…`);
      process.exitCode = 1;
    }
  }

  if (!process.exitCode) {
    console.log(`\nPASS ${passed}/${PROMPTS.length} diverse prompts (${Math.round(total / 1000)}s total)`);
  } else {
    console.log(`\nFAIL ${passed}/${PROMPTS.length} passed`);
  }
}

main().catch((error) => {
  console.error("FAIL", error.message);
  process.exit(1);
});
