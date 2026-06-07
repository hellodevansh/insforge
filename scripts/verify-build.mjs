/**
 * Full build smoke test — discovery + generation (no API, no state wipe).
 * Usage: cd apps/studio && npx tsx --env-file=.env.local ../../scripts/verify-build.mjs
 */
import { startDiscovery, continueDiscovery } from "../apps/studio/lib/discovery.ts";
import { generateApplication } from "../apps/studio/lib/generator.ts";

const prompt =
  "Our friend group of six keeps losing track of who chose dinner. Record who picked last and show whose turn it is next.";

console.log("=== Discovery ===");
const t0 = Date.now();
let discovery = await startDiscovery(prompt);
console.log(`startDiscovery: ${Date.now() - t0}ms, complete=${discovery.complete}`);

if (!discovery.complete && discovery.currentQuestions.length) {
  const t1 = Date.now();
  discovery = await continueDiscovery(
    prompt,
    discovery,
    "Six people. Log each dinner pick with date and restaurant. Main screen shows current picker and rotation order."
  );
  console.log(`continueDiscovery: ${Date.now() - t1}ms, complete=${discovery.complete}`);
}

if (!discovery.requirements) {
  console.error("FAIL: no requirements locked");
  process.exit(1);
}

console.log("requirements OK:", discovery.requirements.coreJob.slice(0, 60));

console.log("\n=== Generation ===");
const t2 = Date.now();
try {
  const { brief, spec } = await generateApplication(prompt, discovery.requirements, []);
  const ms = Date.now() - t2;
  console.log(`generateApplication: ${ms}ms`);
  console.log("name:", spec.metadata.name);
  console.log("screens:", spec.screens.map((s) => s.id).join(", "));
  console.log("collections:", spec.collections.map((c) => c.id).join(", "));
  console.log("actions:", spec.actions.length);
  console.log("\nPASS build smoke test");
} catch (error) {
  console.error(`FAIL after ${Date.now() - t2}ms:`, error instanceof Error ? error.message : error);
  process.exit(1);
}
