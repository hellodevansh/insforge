/**
 * Read-only verification of discovery heuristics + optional live AI smoke test.
 * Usage: cd apps/studio && npx tsx --env-file=.env.local ../../scripts/verify-summon.mjs
 */
import { startDiscovery } from "../apps/studio/lib/discovery.ts";
import { promptNeedsMoreDiscovery, requirementsBuildGap } from "../apps/studio/lib/requirements-quality.ts";
import { aiAvailable } from "../apps/studio/lib/ai.ts";

const vague = "app for my roommates";
const detailed =
  "Our friend group of six keeps losing track of who chose dinner. Record who picked last and show whose turn it is next.";

console.log("=== Heuristic checks ===");
console.log("vague needs discovery:", promptNeedsMoreDiscovery(vague));
console.log("detailed needs discovery:", promptNeedsMoreDiscovery(detailed));

const weakReq = {
  problem: "track stuff",
  targetUser: "roommates",
  coreJob: "track things",
  primaryWorkflow: ["open app", "save"],
  keyEntities: ["items"],
  mustHaveActions: ["save"],
  tone: "practical",
  successCriteria: "works",
  outOfScope: []
};
console.log("weak requirements gap:", requirementsBuildGap(weakReq));

console.log("\n=== AI available ===", aiAvailable());

if (!aiAvailable()) {
  console.log("SKIP live discovery — no OPENROUTER_API_KEY");
  process.exit(0);
}

console.log("\n=== Live discovery (vague prompt) ===");
const vagueDiscovery = await startDiscovery(vague);
console.log("complete:", vagueDiscovery.complete);
console.log("questions:", vagueDiscovery.currentQuestions?.length ?? 0);
if (vagueDiscovery.currentQuestions?.length) {
  console.log("first Q:", vagueDiscovery.currentQuestions[0].slice(0, 100));
}

console.log("\n=== Live discovery (detailed prompt) ===");
const detailedDiscovery = await startDiscovery(detailed);
console.log("complete:", detailedDiscovery.complete);
console.log("questions:", detailedDiscovery.currentQuestions?.length ?? 0);
if (detailedDiscovery.requirements) {
  console.log("coreJob:", detailedDiscovery.requirements.coreJob.slice(0, 80));
  console.log("build gap:", requirementsBuildGap(detailedDiscovery.requirements));
}

console.log("\nDone.");
