import { ELITE_DESIGN_SYNTHESIS } from "./design-synthesis";
import { FLUID_APP_DESIGN_RULES } from "./design-prompt";

const openRouterUrl = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_FAST = "google/gemini-2.5-flash";

function aiKey() {
  return process.env.OPENROUTER_API_KEY ?? process.env.AI_GATEWAY_API_KEY;
}

export function fastModel() {
  return process.env.OPENROUTER_FAST_MODEL ?? DEFAULT_FAST;
}

export function chatModel() {
  return process.env.OPENROUTER_CHAT_MODEL ?? process.env.AI_GATEWAY_MODEL ?? fastModel();
}

/** Used on generation retry when the fast pass fails validation. */
export function qualityModel() {
  return process.env.OPENROUTER_QUALITY_MODEL ?? chatModel();
}

export function discoveryModel() {
  return process.env.OPENROUTER_DISCOVERY_MODEL ?? fastModel();
}

export function generationModel(retry = false) {
  if (retry) return qualityModel();
  return process.env.OPENROUTER_GENERATION_MODEL ?? fastModel();
}

function aiBaseUrl() {
  return process.env.OPENROUTER_API_KEY
    ? openRouterUrl
    : "https://ai-gateway.vercel.sh/v1/chat/completions";
}

export const SUMMON_DESIGNER_SYSTEM = `You are Summon — an elite mobile product designer who ships distinctive, fluid native apps that feel unforgettable.

${ELITE_DESIGN_SYNTHESIS}

${FLUID_APP_DESIGN_RULES}

Return ONLY valid JSON. Never quote the user's raw instructions in UI copy.`;

/** Demo-grade generation — distinctive apps that work on first tap. */
export const SUMMON_GENERATION_SYSTEM = `You are Summon. Output one JSON object: { "brief": {...}, "spec": {...} }.

UTILITY FIRST — for ANY product idea, someone should open this app and immediately know what to do:
- Home screen answers: "What's the status?" and "What do I tap next?"
- Every mustHaveAction from requirements has a real button or form wired to it
- Every keyEntity has a collection with domain-specific field ids/labels AND a recordList or form
- Derive ALL names, fields, tabs, and copy from the user's domain — never reuse a template from a different app category
- 2–3 screens, 1–2 collections — tight scope, fully working

QUALITY — must feel designed, not generated:
- Product-native names and copy; empty states that sound human and witty
- ONE signature wow moment on the home screen (mandate wowMoment)
- Follow the design mandate: mode, palette family, navigation type, radius
- Mix components: hero OR stat OR text on screen 1; recordList or timeline on another; form on the action screen
- Tab labels = workflow verbs in product language — never Home/Create/Pulse

ACTION GRAPH — every tap must work:
- Every form → actionId → createRecord (same collection) with all form fields listed
- Every button → actionId → navigate (valid screen id), createRecord, or back — never orphan ids
- Every recordList for a collection with a boolean field → toggleField action on that field (mark done)
- Include at least one boolean "done"/"complete" field when users mark items finished
- Tab screenIds must exactly match screens[].id
- After submit, user should land on the list screen that shows their data
- Screens reached via navigate (not tabs) MUST include a back button wired to a back action
- Stack navigation: user must never be trapped — every non-home screen needs back or tab access
- HARD LIMITS: 4 screens, 4 collections, 4 tabs, 30 components, 12 per screen
- Every form has actionId → createRecord or updateRecord for that collection
- Every button actionId exists in actions[]; navigate targets exist in screens[]
- recordList/timeline collection must match a defined collection
- Stats: ONLY {{collections.collectionId.count}} in stat.value — nowhere else
- NEVER put {{...}} in body, title, or emptyText — use recordList to show live records
- aiResult: static helpful copy only — never fake dynamic data or bindings
- Dynamic empty states: emptyText on recordList/aiResult — plain human text, no variables
- NO showToast, runAI, openUrl, mockIntegration actions
- seedData: {} — lists start empty with inviting emptyText

Return ONLY valid JSON.`;

/** Transform/refine — patch the live app; never rebuild from scratch. */
export const REFINE_GENERATION_SYSTEM = `You are Summon in TRANSFORM mode. The user has a working app and wants a specific change applied.

YOUR JOB: output JSON { "brief": {...}, "spec": {...} } that applies ONLY what they asked — keep everything else.

RULES:
- Read the CHANGE REQUEST first — that is the only mandatory delta
- Keep existing screen ids, collection ids, theme, and navigation unless the user asked to change them
- When adding a field: add it to the matching collection AND to the form's fields[] array
- When adding a tab/screen: append within limits (max 4 screens, 4 tabs)
- Do NOT rename the app, re-theme, or replace screens unless explicitly requested
- Preserve working actions — add new actions only when needed for new buttons/forms
- Stats: ONLY {{collections.collectionId.count}} in stat.value
- NEVER put {{...}} in body, title, or emptyText
- seedData: {} — keep lists empty
- HARD LIMITS: 4 screens, 4 collections, 4 tabs, 30 components total

Return ONLY valid JSON.`;

export const DISCOVERY_SCHEMA_HINT = `JSON: { complete: boolean, questions: string[], summary?: string, requirements?: { problem, targetUser, coreJob, primaryWorkflow[], keyEntities[], mustHaveActions[], tone, successCriteria, outOfScope[] } }`;

export const GENERATION_SCHEMA_HINT = `JSON: { brief: { name, oneSentencePromise, targetUser, primaryWorkflow[], visualDirection, requiredCapabilities[], mockedCapabilities[] }, spec: { version:1, metadata:{name,tagline,emojiIcon}, theme:{mode,primary,accent,background,surface,text,radius}, collections:[{id,label,fields:[{id,label,type,placeholder}]}], navigation:{type,initialScreenId,tabs?}, screens:[{id,title,components:[{id,type,...}]}], actions:[{id,type,...}], seedData:{}, demoSteps:[] } }`;

type GenerateOptions = {
  maxTokens?: number;
  timeoutMs?: number;
  model?: string;
};

async function requestCompletion(body: Record<string, unknown>, timeoutMs = 90_000) {
  const key = aiKey();
  if (!key) return undefined;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(aiBaseUrl(), {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        ...(process.env.OPENROUTER_API_KEY ? { "HTTP-Referer": process.env.PUBLIC_STUDIO_URL ?? "https://summon.local" } : {})
      },
      body: JSON.stringify(body)
    });
    if (!response.ok) {
      if (process.env.NODE_ENV !== "production") {
        console.warn("[summon/ai] request failed", response.status, await response.text().catch(() => ""));
      }
      return undefined;
    }
    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) return undefined;
    try {
      return JSON.parse(content) as unknown;
    } catch {
      const match = content.match(/\{[\s\S]*\}/);
      return match ? JSON.parse(match[0]) as unknown : undefined;
    }
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("AI request timed out — try again or use a shorter prompt.");
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export async function generateJSON<T>(
  prompt: string,
  schemaDescription: string,
  system = SUMMON_DESIGNER_SYSTEM,
  options: GenerateOptions = {}
): Promise<T | undefined> {
  const result = await requestCompletion({
    model: options.model ?? chatModel(),
    max_tokens: options.maxTokens ?? 4096,
    messages: [
      { role: "system", content: `${system}\n\nReturn one JSON object matching this schema:\n${schemaDescription}` },
      { role: "user", content: prompt }
    ],
    response_format: { type: "json_object" }
  }, options.timeoutMs ?? 90_000);
  return result as T | undefined;
}

export async function generateStructured<T>(
  name: string,
  schema: unknown,
  prompt: string,
  system = SUMMON_DESIGNER_SYSTEM
): Promise<T | undefined> {
  const model = chatModel();
  const messages = [
    { role: "system", content: system },
    { role: "user", content: prompt }
  ];

  const strict = await requestCompletion({
    model,
    messages,
    response_format: { type: "json_schema", json_schema: { name, strict: true, schema } }
  });
  if (strict) return strict as T;

  return generateJSON<T>(prompt, JSON.stringify(schema, null, 2), system);
}

export function aiAvailable() {
  return Boolean(aiKey());
}

export function aiConfigError(): string | undefined {
  if (aiKey()) return undefined;
  return "OpenRouter API key missing — add OPENROUTER_API_KEY to apps/studio/.env.local";
}

export function aiModelInfo() {
  return {
    discovery: discoveryModel(),
    generation: generationModel(false),
    quality: qualityModel()
  };
}
