import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import type { ExtractedMemory } from "@summon/contracts";

const execFileAsync = promisify(execFile);
const store = process.env.MEMOIR_STORE ?? ".summon/memoir";
const localMemoir = path.join(os.homedir(), ".local", "bin", "memoir");
const memoirBin = process.env.MEMOIR_BIN ?? (existsSync(localMemoir) ? localMemoir : "memoir");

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

export function extractMemories(message: string, appId: string): ExtractedMemory[] {
  const lower = message.toLowerCase();
  const memories: ExtractedMemory[] = [];
  const push = (path: string, content: string, confidence = 0.9) => memories.push({
    path,
    content,
    confidence,
    action: "remember"
  });

  if (/(playful|fun|funny|whimsical|dramatic|absurd)/.test(lower)) {
    push("preferences.visual.personality", "Prefers playful, expressive, and memorable interfaces");
  }
  if (/(minimal|clean|simple|calm)/.test(lower)) {
    push("preferences.visual.density", "Prefers clean and visually calm interfaces");
  }
  if (/(dark|night|black)/.test(lower)) {
    push("preferences.visual.mode", "Prefers dark mode");
  }
  if (/(no sign.?up|without sign.?up|guest|no account)/.test(lower)) {
    push("preferences.product.authentication", "Avoid forced signup unless essential");
  }
  if (/(useful|practical|actually work|real)/.test(lower)) {
    push("preferences.product.utility", "Prioritize genuine usefulness over novelty alone");
  }
  push(`requirements.${appId}.latest`, message, 0.82);
  return memories;
}

export async function rememberAll(memories: ExtractedMemory[], branch?: string) {
  await Promise.all(memories
    .filter((memory) => memory.action === "remember")
    .map((memory) => memoir([
      "remember",
      memory.content,
      "-p",
      memory.path,
      ...(branch ? ["--branch", branch] : [])
    ])));
}
