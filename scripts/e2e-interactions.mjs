/**
 * Interaction E2E — simulates tabbing, forms, record taps, and buttons.
 * Usage: node scripts/e2e-interactions.mjs
 */
const BASE = process.env.STUDIO_URL ?? "http://127.0.0.1:3000";

const PROMPTS = [
  "Roommate chore wheel with our actual tasks — not a generic list. Rotate turns, mark done, see what's overdue.",
  "Track my wine collection with name, vintage, region, rating, and date opened.",
  "Book club app"
];

function genericAnswer(prompt) {
  const lower = prompt.toLowerCase();
  if (/(chore|roommate|rotate|task)/.test(lower)) return "kitchen, trash, bathroom · 4 roommates · weekly · mark done";
  if (/(wine|book|read)/.test(lower)) return "name, vintage, rating, date opened";
  if (/(poker|buy-in|owe)/.test(lower)) return "$20 buy-in, rebuys ok, settle at end";
  if (lower.length < 40) return "track entries · mark done · 3 people · weekly";
  return "name, date, status · add + mark done";
}

async function json(method, path, body) {
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  return { ok: response.ok, data: await response.json() };
}

function samplePayload(collection) {
  const payload = {};
  for (const field of collection.fields ?? []) {
    if (field.type === "number") payload[field.id] = 1;
    else if (field.type === "boolean") payload[field.id] = false;
    else payload[field.id] = "Test";
  }
  return payload;
}

async function simulateInteractions(appId, spec) {
  const issues = [];
  const screenIds = new Set(spec.screens.map((screen) => screen.id));

  for (const tab of spec.navigation.tabs ?? []) {
    if (!screenIds.has(tab.screenId)) issues.push(`bad tab ${tab.screenId}`);
    const screen = spec.screens.find((item) => item.id === tab.screenId);
    if (!screen?.components.length) issues.push(`empty tab screen ${tab.screenId}`);
  }

  for (const action of spec.actions) {
    if (action.type === "navigate" && action.target && !screenIds.has(action.target)) {
      issues.push(`bad navigate ${action.target}`);
    }
  }

  for (const action of spec.actions.filter((item) => item.type === "createRecord")) {
    const collection = spec.collections.find((item) => item.id === action.collection);
    if (!collection) {
      issues.push(`createRecord missing collection ${action.collection}`);
      continue;
    }
    const res = await json("POST", `/api/apps/${appId}/actions`, {
      action,
      payload: samplePayload(collection)
    });
    if (!res.ok || !res.data.records?.length) issues.push(`createRecord failed ${action.id}`);
  }

  const records = (await json("GET", `/api/apps/${appId}`)).data.records ?? [];
  for (const screen of spec.screens) {
    for (const component of screen.components) {
      if (component.type !== "recordList" && component.type !== "timeline") continue;
      const collectionRecords = records.filter((record) => record.collection === component.collection);
      if (!collectionRecords.length) continue;
      const toggle = spec.actions.find(
        (action) => action.type === "toggleField" && action.collection === component.collection
      );
      const boolField = spec.collections
        .find((item) => item.id === component.collection)
        ?.fields.find((field) => field.type === "boolean");
      if (boolField && toggle) {
        const res = await json("POST", `/api/apps/${appId}/actions`, {
          action: toggle,
          payload: { recordId: collectionRecords[0].id }
        });
        if (!res.ok) issues.push(`toggle failed ${toggle.id}`);
      }
    }
  }

  for (const screen of spec.screens) {
    for (const component of screen.components) {
      if (component.type === "button" && component.actionId) {
        const action = spec.actions.find((item) => item.id === component.actionId);
        if (!action) issues.push(`orphan button ${component.id}`);
      }
      if (component.type === "form" && component.actionId) {
        const action = spec.actions.find((item) => item.id === component.actionId);
        if (!action || (action.type !== "createRecord" && action.type !== "updateRecord")) {
          issues.push(`bad form action ${component.id}`);
        }
      }
    }
  }

  const home = spec.navigation.initialScreenId;
  const tabs = new Set(spec.navigation.tabs?.map((tab) => tab.screenId) ?? []);
  for (const screen of spec.screens) {
    if (screen.id === home || tabs.has(screen.id)) continue;
    const hasBack = screen.components.some((component) => {
      if (component.type !== "button" || !component.actionId) return false;
      return spec.actions.find((item) => item.id === component.actionId)?.type === "back";
    });
    if (!hasBack) issues.push(`orphan screen ${screen.id} missing back`);
  }

  return issues;
}

async function runPrompt(prompt) {
  const t0 = Date.now();
  let app = (await json("POST", "/api/apps", { prompt })).data;
  while (app.status === "interviewing" && app.questions?.length) {
    app = (await json("POST", `/api/apps/${app.id}/discover`, { answer: genericAnswer(prompt) })).data;
    if (app.buildError) throw new Error(app.buildError);
  }
  const deadline = Date.now() + 120_000;
  while (app.status !== "ready" && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 750));
    app = (await json("GET", `/api/apps/${app.id}`)).data;
  }
  if (app.status !== "ready") throw new Error(`stuck ${app.status}`);

  const spec = app.versions?.find((version) => version.version === app.activeVersion)?.spec;
  const issues = await simulateInteractions(app.id, spec);
  if (issues.length) throw new Error(issues.join(", "));

  console.log(`  ✓ "${spec.metadata.name}" (${Date.now() - t0}ms)`);
}

async function main() {
  console.log("Interaction E2E\n");
  if (!(await json("GET", "/api/health")).ok) throw new Error("Health check failed");

  let passed = 0;
  for (const prompt of PROMPTS) {
    try {
      await runPrompt(prompt);
      passed += 1;
    } catch (error) {
      console.error(`  ✗ ${error.message}`);
      console.error(`    ${prompt.slice(0, 70)}…`);
      process.exitCode = 1;
    }
  }
  if (!process.exitCode) console.log(`\nPASS ${passed}/${PROMPTS.length}`);
}

main().catch((error) => {
  console.error("FAIL", error.message);
  process.exit(1);
});
