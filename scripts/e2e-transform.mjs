/**
 * Stress-test Transform with changes that used to blow schema limits.
 * Usage: node scripts/e2e-transform.mjs
 */
const BASE = process.env.STUDIO_URL ?? "http://127.0.0.1:3000";

const TRANSFORMS = [
  "Add a note field for where we ate",
  "Add a rating field and show average on the home screen",
  "Make the hero bolder and add a history tab",
  "Add who paid last time and a reminder for whose turn it is"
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

async function main() {
  const prompt =
    "Our friend group of six keeps losing track of who chose dinner. Record who picked last and show whose turn it is next.";

  const create = await json("POST", "/api/apps", { prompt });
  if (!create.data?.id || create.data.status !== "ready") {
    throw new Error(`Create failed: ${JSON.stringify(create.data)}`);
  }

  let appId = create.data.id;
  console.log(`Created v${create.data.activeVersion}: ${create.data.name}`);

  for (const [index, request] of TRANSFORMS.entries()) {
    const t0 = Date.now();
    const refine = await json("POST", `/api/apps/${appId}/refine`, { request });
    const ms = Date.now() - t0;

    if (refine.data.buildError) {
      throw new Error(`Transform ${index + 1} failed (${ms}ms): ${refine.data.buildError}\nRequest: ${request}`);
    }
    if (!refine.ok || refine.data.status !== "ready") {
      throw new Error(`Transform ${index + 1} bad response: ${JSON.stringify(refine.data)}`);
    }

    const spec = refine.data.versions?.find((v) => v.version === refine.data.activeVersion)?.spec;
    const screens = spec?.screens?.length ?? 0;
    const collections = spec?.collections?.length ?? 0;
    if (screens > 4 || collections > 4) {
      throw new Error(`Transform ${index + 1} exceeded limits: ${screens} screens, ${collections} collections`);
    }

    const fields = spec?.collections?.flatMap((collection) => collection.fields.map((field) => field.id)) ?? [];
    if (/note/i.test(request) && !fields.some((id) => /note|location|restaurant|where/.test(id))) {
      throw new Error(`Transform ${index + 1} did not add note field. Fields: ${fields.join(", ")}`);
    }
    if (/rating/i.test(request) && !fields.some((id) => /rating|score/.test(id))) {
      throw new Error(`Transform ${index + 1} did not add rating field. Fields: ${fields.join(", ")}`);
    }
    if (/history tab/i.test(request) && !spec?.screens?.some((screen) => /history/i.test(screen.id))) {
      throw new Error(`Transform ${index + 1} did not add history screen`);
    }

    console.log(`  ✓ v${refine.data.activeVersion} (${ms}ms) — "${request.slice(0, 50)}…" [${screens} screens, ${collections} cols]`);
  }

  console.log("\nPASS transform stress test");
}

main().catch((error) => {
  console.error("\nFAIL", error.message);
  process.exit(1);
});
