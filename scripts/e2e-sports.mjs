/**
 * Sports demo flow — lineup + pickup + softball through discovery → build → actions.
 * Usage: node scripts/e2e-sports.mjs
 */
const BASE = process.env.STUDIO_URL ?? "http://127.0.0.1:3000";

const PROMPTS = [
  "Youth soccer coach lineup picker for Saturday games — 11 starters with positions (GK, defense, mid, forward), bench subs, and mark who played last week.",
  "Weekly pickup basketball at the park — track who's confirmed, who's on the waitlist, who paid court fees, and whose turn it is to bring the ball.",
  "Rec league softball team — set batting order before each game, log subs and innings played, and rotate who sits so everyone gets fair time."
];

const ANSWERS = [
  "U12 team, 14 players, 4-4-2, mark played last week yes/no",
  "10 regulars, $5 court fee, 2 on waitlist, rotate ball carrier weekly",
  "12 players, 7 innings, batting order 1-9, log subs per inning"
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

  return issues;
}

async function runPrompt(prompt, answer, index) {
  const label = prompt.slice(0, 48).replace(/\s+/g, " ");
  const t0 = Date.now();
  const create = await json("POST", "/api/apps", { prompt });
  if (!create.data?.id) throw new Error(`create failed ${JSON.stringify(create.data)}`);

  let app = create.data;
  let turns = 0;

  while (app.status === "interviewing" && app.questions?.length) {
    turns += 1;
    if (turns > 3) throw new Error("discovery exceeded 3 turns");
    const discover = await json("POST", `/api/apps/${app.id}/discover`, { answer });
    if (discover.data.buildError) throw new Error(`build ${discover.data.buildError}`);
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
      payload[field.id] = field.type === "number" ? 7 : field.type === "boolean" ? true : "Test";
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
  console.log(`      ${label}${prompt.length > 48 ? "…" : ""}`);
  return ms;
}

async function main() {
  console.log(`Sports demo E2E (${PROMPTS.length} prompts)\n`);
  const health = await json("GET", "/api/health");
  if (!health.ok) throw new Error("Health check failed");

  let total = 0;
  for (let index = 0; index < PROMPTS.length; index += 1) {
    total += await runPrompt(PROMPTS[index], ANSWERS[index], index);
  }

  console.log(`\nPASS ${PROMPTS.length}/${PROMPTS.length} sports demos (${Math.round(total / 1000)}s total)`);
}

main().catch((error) => {
  console.error("\nFAIL", error.message);
  process.exit(1);
});
