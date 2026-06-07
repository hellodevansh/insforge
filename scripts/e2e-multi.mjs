/**
 * Multi-prompt E2E — tests create, spec validity, and form actions.
 * Usage: node scripts/e2e-multi.mjs
 */
const BASE = process.env.STUDIO_URL ?? "http://127.0.0.1:3000";

function genericAnswer(prompt) {
  const lower = prompt.toLowerCase();
  if (/(chore|roommate|rotate|task)/.test(lower)) return "kitchen, trash, bathroom · 4 roommates · weekly · mark done";
  if (/(wine|book|read)/.test(lower)) return "name, vintage, rating, date opened";
  if (/(poker|buy-in|owe)/.test(lower)) return "$20 buy-in, rebuys ok, settle at end";
  if (lower.length < 40) return "track entries · mark done · 3 people · weekly";
  return "name, date, status · add + mark done";
}

const PROMPTS = [
  {
    name: "dinner",
    prompt: "Our friend group of six keeps losing track of who chose dinner. Record who picked last and show whose turn it is next.",
    answer: null
  },
  {
    name: "vague-chores",
    prompt: "app for my roommates",
    answer: "kitchen, trash, vacuum · 4 roommates · weekly · mark done"
  },
  {
    name: "poker",
    prompt: "Home poker game tracker — buy-ins, rebuys, and who owes what at the end of the night, using our house rules.",
    answer: "$20 buy-in, rebuys ok, settle at end"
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

function validateSpec(spec) {
  const issues = [];
  if (!spec?.screens?.length) issues.push("no screens");
  if (!spec?.collections?.length) issues.push("no collections");
  if (!spec?.actions?.length) issues.push("no actions");
  const screenIds = new Set(spec?.screens?.map((s) => s.id) ?? []);
  if (!screenIds.has(spec?.navigation?.initialScreenId)) issues.push("bad initialScreenId");
  for (const action of spec?.actions ?? []) {
    if (action.type === "navigate" && action.target && !screenIds.has(action.target)) {
      issues.push(`navigate→${action.target}`);
    }
  }
  const actionIds = new Set(spec?.actions?.map((a) => a.id) ?? []);
  for (const screen of spec?.screens ?? []) {
    for (const c of screen.components ?? []) {
      if ((c.type === "form" || c.type === "button") && c.actionId && !actionIds.has(c.actionId)) {
        issues.push(`orphan ${c.actionId}`);
      }
      for (const field of ["body", "title", "emptyText", "value"]) {
        const text = c[field];
        if (typeof text !== "string" || !/\{\{/.test(text)) continue;
        if (field === "value" && c.type === "stat" && /^\{\{collections\.[^.]+\.count\}\}$/.test(text.trim())) continue;
        issues.push(`binding leak in ${c.id}.${field}`);
      }
    }
  }
  return issues;
}

async function runPrompt({ name, prompt, answer }) {
  const t0 = Date.now();
  const create = await json("POST", "/api/apps", { prompt });
  if (!create.data?.id) throw new Error(`${name}: create failed ${JSON.stringify(create.data)}`);

  let app = create.data;
  while (app.status === "interviewing" && app.questions?.length) {
    const discover = await json("POST", `/api/apps/${app.id}/discover`, {
      answer: answer ?? genericAnswer(prompt)
    });
    if (discover.data.buildError) throw new Error(`${name}: build ${discover.data.buildError}`);
    if (discover.data.error && !discover.data.versions?.length) {
      throw new Error(`${name}: discover ${discover.data.error}`);
    }
    app = discover.data;
    if (app.status !== "interviewing" || !app.questions?.length) break;
  }

  if (app.status !== "ready") {
    const poll = await json("GET", `/api/apps/${app.id}`);
    app = poll.data;
  }

  if (app.status !== "ready") throw new Error(`${name}: stuck status=${app.status}`);

  const spec = app.versions?.find((v) => v.version === app.activeVersion)?.spec;
  const issues = validateSpec(spec);
  if (issues.length) throw new Error(`${name}: spec issues: ${issues.join(", ")}`);

  const formAction = spec.actions.find((a) => a.type === "createRecord");
  if (formAction) {
    const payload = {};
    const collection = spec.collections.find((c) => c.id === formAction.collection);
    for (const field of collection?.fields ?? []) {
      payload[field.id] = field.type === "number" ? 1 : "Test";
    }
    const actionRes = await json("POST", `/api/apps/${app.id}/actions`, {
      action: formAction,
      payload
    });
    if (!actionRes.ok || !actionRes.data.records?.length) {
      throw new Error(`${name}: createRecord action failed`);
    }
  }

  const ms = Date.now() - t0;
  console.log(`  ✓ ${name} — "${spec.metadata.name}" (${spec.screens.length} screens, ${ms}ms)`);
  return { name, ms, spec };
}

async function main() {
  console.log("Multi-prompt E2E\n");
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
    const total = results.reduce((n, r) => n + r.ms, 0);
    console.log(`\nPASS ${results.length} prompts (${Math.round(total / 1000)}s total)`);
  }
}

main().catch((error) => {
  console.error("FAIL", error.message);
  process.exit(1);
});
