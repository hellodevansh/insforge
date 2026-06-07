import {
  formatRequirementsForGeneration,
  productBriefSchema,
  type AppSpec,
  type DiscoveryState,
  type ExtractedMemory,
  type ProductBrief,
  type ProductRequirements
} from "@summon/contracts";
import {
  aiConfigError,
  generateJSON,
  generationModel,
  REFINE_GENERATION_SYSTEM,
  SUMMON_GENERATION_SYSTEM
} from "./ai";
import { createDesignMandate, formatDesignMandate, looksSamey } from "./design-diversity";
import { looksIncoherent } from "./functional-coherence";
import { applicationGenerationSchema } from "./generation-schemas";
import { parseAndRepairSpec } from "./spec-repair";
import { startDiscovery } from "./discovery";
import { GENERATION_MEMORY_PREAMBLE } from "./memory-policy";
import {
  applyDeterministicTransform,
  formatRefineDesignLock,
  fullSpecForRefine,
  mergeRefinedSpec,
  parseTransformIntent,
  transformWasApplied
} from "./refine-spec";

function memoryBlock(memories: ExtractedMemory[]) {
  if (!memories.length) return "";
  return `\nCross-app constraints only:\n${memories.map((memory) => `- ${memory.content}`).join("\n")}\n${GENERATION_MEMORY_PREAMBLE}`;
}

/** @deprecated Use startDiscovery from ./discovery */
export async function createInterview(prompt: string) {
  const started = await startDiscovery(prompt);
  return started.currentQuestions;
}

type GeneratedApplication = { brief: ProductBrief; spec: AppSpec };

type AttemptFailure = {
  parseError?: string;
  incoherent?: string;
};

function describeFailure(failure: AttemptFailure): string {
  if (failure.parseError) return failure.parseError;
  if (failure.incoherent) return failure.incoherent;
  return "unknown validation error";
}

function repairBrief(
  raw: unknown,
  requirements: ProductRequirements,
  priorBrief?: ProductBrief
): ProductBrief | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const brief = raw as Record<string, unknown>;
  const trim = (value: unknown, max: number) =>
    typeof value === "string" ? value.trim().slice(0, max) : value;

  const repaired = {
    ...brief,
    name: trim(brief.name ?? priorBrief?.name, 40),
    oneSentencePromise: trim(brief.oneSentencePromise ?? priorBrief?.oneSentencePromise, 180),
    targetUser: trim(brief.targetUser ?? requirements.targetUser, 120),
    primaryWorkflow: Array.isArray(brief.primaryWorkflow)
      ? brief.primaryWorkflow.slice(0, 6).map((step) => trim(step, 120))
      : requirements.primaryWorkflow,
    visualDirection: trim(brief.visualDirection ?? priorBrief?.visualDirection, 280),
    requiredCapabilities: Array.isArray(brief.requiredCapabilities)
      ? brief.requiredCapabilities.slice(0, 8)
      : priorBrief?.requiredCapabilities ?? [],
    mockedCapabilities: Array.isArray(brief.mockedCapabilities)
      ? brief.mockedCapabilities.slice(0, 5)
      : priorBrief?.mockedCapabilities ?? []
  };

  const parsed = productBriefSchema.safeParse(repaired);
  return parsed.success ? parsed.data : undefined;
}

function briefFromPrior(priorSpec: AppSpec): ProductBrief {
  return {
    name: priorSpec.metadata.name,
    oneSentencePromise: priorSpec.metadata.tagline,
    targetUser: "Existing users",
    primaryWorkflow: ["Use the app"],
    visualDirection: `${priorSpec.theme.mode} theme, ${priorSpec.theme.radius} radius`,
    requiredCapabilities: [],
    mockedCapabilities: []
  };
}

async function generateBriefAndSpec(
  prompt: string,
  requirements: ProductRequirements,
  memories: ExtractedMemory[],
  mandateSeed: string,
  options: { priorSpec?: AppSpec; mode?: "create" | "refine"; changeRequest?: string } = {}
) {
  const configError = aiConfigError();
  if (configError) throw new Error(configError);

  const isRefine = options.mode === "refine" && options.priorSpec;
  const priorSpec = options.priorSpec;
  const changeRequest = options.changeRequest?.trim() ?? "";
  const intent = isRefine ? parseTransformIntent(changeRequest) : null;

  const mandate = isRefine ? undefined : createDesignMandate(mandateSeed);

  const userPrompt = isRefine && priorSpec
    ? `# CHANGE REQUEST (apply exactly — this is the only mandatory change)
${changeRequest}

${formatRefineDesignLock(priorSpec)}

## Current app spec (patch this — do not rebuild)
${JSON.stringify(fullSpecForRefine(priorSpec))}

## Original product context
${formatRequirementsForGeneration(prompt, requirements)}${memoryBlock(memories)}

Output brief + full updated spec. Apply the change request above. Keep ids, theme, and working flows unless the user asked otherwise. seedData {}.`
    : `${formatRequirementsForGeneration(prompt, requirements)}${memoryBlock(memories)}

${formatDesignMandate(mandate!)}

Build brief + spec. primaryWorkflow in brief must match requirements. seedData {}.
HARD LIMITS: max 4 screens, max 4 collections, max 4 tabs, max 30 components.`;

  let lastFailure: AttemptFailure = {};
  let lastValid: { brief: ProductBrief; spec: AppSpec } | undefined;

  const schemaHint = JSON.stringify(applicationGenerationSchema);
  const system = isRefine ? REFINE_GENERATION_SYSTEM : SUMMON_GENERATION_SYSTEM;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const retry = attempt > 0;
    const retryNote = retry
      ? `\n\nRETRY ${attempt}: ${describeFailure(lastFailure)}.${
        isRefine
          ? " Apply the CHANGE REQUEST. Keep prior screen/collection ids. Add requested fields to collection + form."
          : " Fix the issue. Use 2–3 screens, 1–2 collections. No {{...}} in copy fields. Home screen must have list/stat/form."
      }`
      : "";

    const generated = await generateJSON<GeneratedApplication>(
      `${userPrompt}${retryNote}`,
      schemaHint,
      system,
      {
        model: generationModel(retry),
        maxTokens: retry ? 8192 : isRefine ? 7168 : 6144,
        timeoutMs: retry ? 90_000 : isRefine ? 70_000 : 55_000
      }
    );

    if (!generated) {
      lastFailure = { parseError: "AI returned no valid JSON" };
      continue;
    }

    const priorBrief = priorSpec ? briefFromPrior(priorSpec) : undefined;
    const briefParsed = repairBrief(generated.brief, requirements, priorBrief);
    const repairedRaw = parseAndRepairSpec(generated.spec);
    if (!briefParsed || !repairedRaw) {
      lastFailure = {
        parseError: !briefParsed
          ? "brief invalid: schema mismatch after repair"
          : "spec invalid: could not fit schema after repair"
      };
      continue;
    }

    const repairedSpec = isRefine && priorSpec
      ? mergeRefinedSpec(priorSpec, repairedRaw, changeRequest)
      : repairedRaw;

    const incoherent = looksIncoherent(repairedSpec, requirements);
    const samey = isRefine ? null : looksSamey(repairedSpec);
    const transformMiss = isRefine && priorSpec && intent
      ? transformWasApplied(priorSpec, repairedSpec, intent)
      : null;

    if (!incoherent && !samey && !transformMiss) {
      return { brief: briefParsed, spec: repairedSpec, mandate };
    }

    lastFailure = {
      incoherent: incoherent ?? samey ?? transformMiss ?? undefined
    };
    lastValid = { brief: briefParsed, spec: repairedSpec };
  }

  if (lastValid) return { ...lastValid, mandate };

  if (isRefine && priorSpec && changeRequest) {
    const deterministic = applyDeterministicTransform(priorSpec, parseTransformIntent(changeRequest));
    const repaired = parseAndRepairSpec(deterministic);
    if (repaired && JSON.stringify(repaired) !== JSON.stringify(priorSpec)) {
      return { brief: briefFromPrior(priorSpec), spec: repaired, mandate };
    }
  }

  const failure = describeFailure(lastFailure);
  if (options.mode === "refine") {
    throw new Error(
      `Transform could not apply that change (${failure}). Try a smaller tweak — e.g. "add a notes field" or "make the hero bolder".`
    );
  }

  throw new Error(
    `Summon could not design a coherent app (${failure}). Add a bit more detail about workflow and data.`
  );
}

export async function generateApplication(
  prompt: string,
  requirements: ProductRequirements,
  memories: ExtractedMemory[],
  options: { priorSpec?: AppSpec; mode?: "create" | "refine"; changeRequest?: string } = {}
) {
  const seed = options.mode === "refine"
    ? `refine|${options.changeRequest ?? ""}|${options.priorSpec?.metadata.name ?? ""}`
    : `${prompt}|${JSON.stringify(requirements)}|${Date.now()}`;
  const { brief, spec } = await generateBriefAndSpec(prompt, requirements, memories, seed, options);
  return { brief, spec };
}

export function looksGeneric(spec: AppSpec): boolean {
  return looksSamey(spec) !== null;
}

export type { DiscoveryState };
