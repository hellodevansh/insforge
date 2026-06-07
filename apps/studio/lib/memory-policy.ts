import type { ExtractedMemory } from "@summon/contracts";

/** Paths that may persist across apps — hard product constraints only, never look & feel. */
const ESSENTIAL_GLOBAL_PATHS = new Set([
  "preferences.product.authentication",
  "preferences.product.accessibility",
  "preferences.product.privacy"
]);

const VISUAL_PATH_PREFIXES = [
  "preferences.visual.",
  "preferences.interaction.",
  "preferences.aesthetic."
];

export function isEssentialGlobalMemory(path: string): boolean {
  return ESSENTIAL_GLOBAL_PATHS.has(path);
}

export function isVisualOrStyleMemory(path: string): boolean {
  return VISUAL_PATH_PREFIXES.some((prefix) => path.startsWith(prefix));
}

export function isAppScopedMemory(path: string, appId: string): boolean {
  return path.startsWith(`requirements.${appId}.`) || path.startsWith(`rejections.${appId}.`);
}

/** Keep only memories safe to inject into generation for this app. */
export function memoriesForGeneration(
  appId: string,
  sources: ExtractedMemory[]
): ExtractedMemory[] {
  const map = new Map<string, ExtractedMemory>();
  for (const memory of sources) {
    if (memory.action === "forget") continue;
    if (isVisualOrStyleMemory(memory.path)) continue;
    if (isEssentialGlobalMemory(memory.path)) {
      map.set(memory.path, memory);
      continue;
    }
    if (isAppScopedMemory(memory.path, appId)) {
      map.set(memory.path, memory);
    }
  }
  return [...map.values()];
}

/** Product DNA panel — essentials globally, full context for the current app only. */
export function memoriesForProductDna(
  appId: string | undefined,
  globalMemories: ExtractedMemory[],
  appMemories: ExtractedMemory[] = []
): ExtractedMemory[] {
  const map = new Map<string, ExtractedMemory>();
  for (const memory of globalMemories) {
    if (isEssentialGlobalMemory(memory.path)) map.set(memory.path, memory);
  }
  if (appId) {
    for (const memory of appMemories) {
      if (isAppScopedMemory(memory.path, appId) || memory.path.startsWith(`requirements.${appId}.`)) {
        map.set(memory.path, memory);
      }
    }
  }
  return [...map.values()];
}

/** Split extracted memories: global essentials vs app-local only. */
export function partitionExtractedMemories(memories: ExtractedMemory[]) {
  const global: ExtractedMemory[] = [];
  const appLocal: ExtractedMemory[] = [];
  for (const memory of memories) {
    if (isEssentialGlobalMemory(memory.path)) global.push(memory);
    else appLocal.push(memory);
  }
  return { global, appLocal };
}

/** Memoir recall patterns — never pull visual/style from prior apps. */
export function recallPatternsForApp(appId: string): string[] {
  return [
    "preferences.product.authentication",
    "preferences.product.accessibility",
    "preferences.product.privacy",
    `requirements.${appId}.*`,
    `rejections.${appId}.*`
  ];
}

export const MEMORY_EXTRACTION_SYSTEM = `Extract memories for Summon. STRICT RULES:

STORE GLOBALLY (path must be exactly one of these) ONLY when the user explicitly states a cross-app constraint:
- preferences.product.authentication — e.g. no signup, guest-only
- preferences.product.accessibility — e.g. large text, screen reader
- preferences.product.privacy — e.g. no cloud sync, local-only

NEVER store globally or as reusable style:
- Visual aesthetic, colors, dark/light mode, typography, mood, vibe
- Layout patterns, navigation style, component choices from other apps
- Generic phrases like "make it useful" or "clean interface"
- Anything that would make the next app look or feel like a previous one

Per-app only: requirements.<appId>.<topic> for facts about THIS product.

Return at most 3 memories. When unsure, return [].`;

export const GENERATION_MEMORY_PREAMBLE = `Cross-app constraints ONLY (hard rules, not design direction).
Do NOT reuse palette, typography, navigation, layout, or UX patterns from other Summon apps.
Each app must feel like a new product with its own aesthetic from the design mandate and locked requirements.`;
