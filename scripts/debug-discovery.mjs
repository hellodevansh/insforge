import { startDiscovery, continueDiscovery } from "../apps/studio/lib/discovery.ts";
import { requirementsBuildGap, promptNeedsMoreDiscovery } from "../apps/studio/lib/requirements-quality.ts";

const prompt =
  "Our friend group of six keeps losing track of who chose dinner. Record who picked last and show whose turn it is next.";

const d1 = await startDiscovery(prompt);
console.log("start:", { complete: d1.complete, q: d1.currentQuestions?.length, hasReq: !!d1.requirements });

const answer =
  "Six people. Log each dinner pick with date and restaurant. Main screen shows current picker and rotation order.";

const d2 = await continueDiscovery(prompt, d1, answer);
console.log("continue:", {
  complete: d2.complete,
  q: d2.currentQuestions,
  hasReq: !!d2.requirements,
  turns: d2.turns.length
});
if (d2.requirements) {
  console.log("gap:", requirementsBuildGap(d2.requirements));
  console.log("promptNeedsMore:", promptNeedsMoreDiscovery(prompt));
}
