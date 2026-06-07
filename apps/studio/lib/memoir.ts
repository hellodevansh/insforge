import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { extractedMemorySchema, type ExtractedMemory } from "@summon/contracts";
import { zodToJsonSchema } from "zod-to-json-schema";
import { generateStructured } from "./ai";
import {
  MEMORY_EXTRACTION_SYSTEM,
  isEssentialGlobalMemory,
  partitionExtractedMemories
} from "./memory-policy";

const execFileAsync = promisify(execFile);
const localMemoir = path.join(os.homedir(), ".local", "bin", "memoir");
const memoirBin = process.env.MEMOIR_BIN ?? (existsSync(localMemoir) ? localMemoir : "memoir");

export function memoirStorePath() {
  const configured = process.env.MEMOIR_STORE ?? "../../.summon/memoir";
  return path.isAbsolute(configured)
    ? configured
    : path.resolve(process.cwd(), configured);
}

const store = memoirStorePath();

async function memoir(args: string[]) {
  try {
    const { stdout } = await execFileAsync(memoirBin, ["--json", "-s", store, ...args], {
      cwd: process.cwd(),
      timeout: 5_000,
      env: { ...process.env, MEMOIR_JSON: "1" }
    });
    return stdout.trim();
  } catch {
    return undefined;
  }
}

function extractMemoriesRegex(message: string, appId: string): ExtractedMemory[] {
  const lower = message.toLowerCase();
  const memories: ExtractedMemory[] = [];
  const push = (memoryPath: string, content: string, confidence = 0.9) => memories.push({
    path: memoryPath,
    content,
    confidence,
    action: "remember"
  });

  if (/(no sign.?up|without sign.?up|guest|no account)/.test(lower)) {
    push("preferences.product.authentication", "Avoid forced signup unless essential");
  }
  if (/(screen reader|accessibility|large text|low vision|wcag)/.test(lower)) {
    push("preferences.product.accessibility", "Accessibility requirements stated in prompt");
  }
  if (/(local.?only|no cloud|offline.?only|on.?device only|privacy)/.test(lower)) {
    push("preferences.product.privacy", "Privacy/local-data preference stated in prompt");
  }
  push(`requirements.${appId}.latest`, message.slice(0, 300), 0.82);
  return memories;
}

export async function extractMemories(message: string, appId: string): Promise<ExtractedMemory[]> {
  if (process.env.MEMOIR_USE_AI !== "true") {
    return extractMemoriesRegex(message, appId);
  }

  const generated = await generateStructured<{ memories: ExtractedMemory[] }>(
    "summon_memories",
    {
      type: "object",
      additionalProperties: false,
      properties: {
        memories: {
          type: "array",
          maxItems: 3,
          items: zodToJsonSchema(extractedMemorySchema, { target: "openApi3" })
        }
      },
      required: ["memories"]
    },
    `Extract memories for app ${appId}. Message: "${message}"`,
    MEMORY_EXTRACTION_SYSTEM
  );

  const parsed = generated?.memories
    ?.map((memory) => extractedMemorySchema.safeParse(memory))
    .filter((result) => result.success)
    .map((result) => result.data)
    .filter((memory) => isEssentialGlobalMemory(memory.path) || memory.path.startsWith(`requirements.${appId}.`)) ?? [];

  if (parsed.length) {
    const latest = parsed.find((memory) => memory.path === `requirements.${appId}.latest`);
    if (!latest) {
      parsed.push({
        path: `requirements.${appId}.latest`,
        content: message.slice(0, 300),
        confidence: 0.82,
        action: "remember"
      });
    }
    return parsed;
  }
  return extractMemoriesRegex(message, appId);
}

export async function recallMemories(patterns: string[]) {
  const results: ExtractedMemory[] = [];
  const chunks = await Promise.all(patterns.map(async (pattern) => {
    const raw = await memoir(["get", "-p", pattern]);
    if (!raw) return [] as ExtractedMemory[];
    try {
      const data = JSON.parse(raw) as { path?: string; content?: string } | Array<{ path?: string; content?: string }>;
      const items = Array.isArray(data) ? data : [data];
      const parsed: ExtractedMemory[] = [];
      for (const item of items) {
        if (!item.path || !item.content) continue;
        const result = extractedMemorySchema.safeParse({
          path: item.path,
          content: item.content,
          confidence: 0.85,
          action: "remember"
        });
        if (result.success) parsed.push(result.data);
      }
      return parsed;
    } catch {
      return [] as ExtractedMemory[];
    }
  }));
  for (const chunk of chunks) results.push(...chunk);
  return results;
}

export async function rememberAll(memories: ExtractedMemory[], branch?: string) {
  const { global, appLocal } = partitionExtractedMemories(memories);
  const remember = (items: ExtractedMemory[], args: string[]) => Promise.all(items
    .filter((memory) => memory.action === "remember")
    .map((memory) => memoir(["remember", memory.content, "-p", memory.path, ...args])));

  await remember(global, []);
  if (branch && appLocal.length) await remember(appLocal, ["--branch", branch]);
}

export async function branchMemoir(name: string) {
  await memoir(["branch", name]);
}

/** Wipe the Memoir CLI store and recreate an empty one. */
export async function resetMemoirStore() {
  const storePath = memoirStorePath();
  await fs.rm(storePath, { recursive: true, force: true });
  await fs.mkdir(path.dirname(storePath), { recursive: true });
  await execFileAsync(memoirBin, ["--json", "new", storePath], {
    cwd: process.cwd(),
    env: { ...process.env, MEMOIR_JSON: "1" }
  });
}
