import { startDiscovery } from "../apps/studio/lib/discovery.ts";
import { generateJSON, GENERATION_SCHEMA_HINT, generationModel, SUMMON_GENERATION_SYSTEM } from "../apps/studio/lib/ai.ts";
import { formatRequirementsForGeneration } from "@summon/contracts";
import { createDesignMandate, formatDesignMandate } from "../apps/studio/lib/design-diversity.ts";
import { appSpecSchema, productBriefSchema } from "@summon/contracts";

const prompt = "Our friend group of six keeps losing track of who chose dinner. Record who picked last and show whose turn it is next.";
const d = await startDiscovery(prompt);
const req = d.requirements;
if (!req) { console.error("no req"); process.exit(1); }
const mandate = createDesignMandate("test");
const userPrompt = `${formatRequirementsForGeneration(prompt, req)}\n\n${formatDesignMandate(mandate)}\n\nBuild brief + spec. seedData {}.`;

const raw = await generateJSON(
  userPrompt,
  GENERATION_SCHEMA_HINT,
  SUMMON_GENERATION_SYSTEM,
  { model: generationModel(false), maxTokens: 6144, timeoutMs: 50000 }
);
console.log("raw keys:", raw ? Object.keys(raw) : null);
const brief = productBriefSchema.safeParse(raw?.brief);
const spec = appSpecSchema.safeParse(raw?.spec);
console.log("brief ok:", brief.success, brief.success ? "" : brief.error.issues.slice(0, 3));
console.log("spec ok:", spec.success, spec.success ? "" : spec.error.issues.slice(0, 5));
