import { productRequirementsSchema, type ProductRequirements } from "@summon/contracts";

const GENERIC_ENTITY = /^(items?|things?|data|records?|stuff|entries|users?|activity log|logged entries)$/i;

const ACTION_VERBS =
  /\b(track|log|record|show|save|add|create|mark|manage|list|count|schedule|remind|rotate|pick|share|split|monitor|catalog|inventory|plan|organize|choose|update|complete|store|note|capture|remember|compare|find|search|filter|sort|calculate|settle|assign|check|remind|notify)\b/i;

/** Too short or generic to build without at least one follow-up. */
export function promptIsVague(prompt: string): boolean {
  const trimmed = prompt.trim();
  if (trimmed.length < 40) return true;
  if (trimmed.length < 65 && !/[.,;:!?—-]/.test(trimmed)) return true;
  if (/^(make|build|create|need|want|i need|an?\s+app)\b/i.test(trimmed) && trimmed.split(/\s+/).length < 10) {
    return true;
  }
  return false;
}

/** Prompt asks for specificity the model would have to invent. */
export function promptHasAmbiguitySignals(prompt: string): boolean {
  const lower = prompt.toLowerCase();
  return /\b(actual|real|specific|our own|not generic|not a generic|custom|personal|house rules|our rules)\b/.test(lower)
    || /\b(something|stuff|things|whatever|etc\.?)\b/.test(lower)
    || /\bapp\s+(for|to)\s+(my|our|the)\s+\w+\s*\.?\s*$/i.test(prompt.trim());
}

/** Detailed, unambiguous prompts can skip straight to build. */
export function promptIsExplicitlyComplete(prompt: string): boolean {
  if (promptIsVague(prompt) || promptHasAmbiguitySignals(prompt)) return false;

  const trimmed = prompt.trim();
  const sentences = trimmed.split(/[.!?]/).filter((part) => part.trim().length > 8);
  const hasActions = ACTION_VERBS.test(trimmed);
  const commaCount = trimmed.match(/,/g)?.length ?? 0;
  const hasFieldHints = /\b(name|date|time|amount|price|status|score|rating|notes|type|category|who|when|where|vintage|region|rate|hours|pill|dose|client|project)\b/i.test(trimmed)
    || commaCount >= 2;

  if (trimmed.length >= 130 && hasActions && sentences.length >= 2) return true;
  if (trimmed.length >= 70 && hasActions && hasFieldHints && commaCount >= 2) return true;
  if (trimmed.length >= 90 && hasActions && sentences.length >= 2 && hasFieldHints) return true;
  if (trimmed.length >= 100 && hasActions && hasFieldHints) return true;

  return false;
}

export function promptNeedsMoreDiscovery(prompt: string): boolean {
  return !promptIsExplicitlyComplete(prompt);
}

/** Returns a reason when requirements are too vague to build reliably. */
export function requirementsBuildGap(requirements: ProductRequirements): string | null {
  if (requirements.keyEntities.some((entity) => GENERIC_ENTITY.test(entity.trim()))) {
    return "the specific things you track (concrete names — not generic 'items' or 'entries')";
  }
  if (requirements.primaryWorkflow.length < 2) {
    return "at least 2 concrete workflow steps (open app → do X → see Y)";
  }
  if (requirements.mustHaveActions.length < 2) {
    return "at least 2 must-have actions (e.g. add entry, mark done, view list)";
  }
  const avgStep = requirements.primaryWorkflow.reduce((total, step) => total + step.length, 0)
    / requirements.primaryWorkflow.length;
  if (avgStep < 10) {
    return "more specific workflow steps (who does what, what gets saved, what they see next)";
  }
  return null;
}

export function parseRequirements(raw: unknown): ProductRequirements | undefined {
  const parsed = productRequirementsSchema.safeParse(raw);
  return parsed.success ? parsed.data : undefined;
}

/** Brief answers still count — comma lists, numbers, or a few words. */
export function answerHasUsefulSignal(answer: string): boolean {
  const trimmed = answer.trim();
  if (!trimmed) return false;
  if (trimmed.length >= 24) return true;
  if (/\d/.test(trimmed)) return true;
  if (trimmed.includes(",")) return true;
  if (trimmed.split(/\s+/).filter(Boolean).length >= 3) return true;
  if (/\b(yes|no|daily|weekly|monthly|both|add|mark|view|list|done|rotate)\b/i.test(trimmed)) return true;
  return false;
}

/** Questions designed for short answers — lists, numbers, pick-one. */
export function clarityQuestionsForPrompt(prompt: string, gap?: string | null): string[] {
  const lower = prompt.toLowerCase();
  const candidates: string[] = [];

  if (gap) {
    candidates.push(`Quick fill-in: ${gap} (a few words or comma-separated list is fine)`);
  }

  if (promptIsVague(prompt)) {
    candidates.push("What should this app do in one line?");
  }

  if (/(chore|task|rotate|roommate|clean|todo|habit)/.test(lower)) {
    candidates.push("Which tasks? (comma list, e.g. kitchen, trash, bathroom)");
    candidates.push("How many people, and how often does it rotate? (e.g. 4 roommates, weekly)");
  } else if (/(wine|inventory|collection|catalog|library|books?)/.test(lower)) {
    candidates.push("What fields per item? (comma list, e.g. name, date, rating)");
  } else if (/(poker|buy-in|owe|split|expense|ledger)/.test(lower)) {
    candidates.push("What numbers matter? (e.g. $20 buy-in, rebuys ok, settle at end)");
  } else if (/(remind|medication|pill|schedule)/.test(lower)) {
    candidates.push("What per entry? (e.g. pill name, time, taken yes/no)");
  } else {
    candidates.push("What do you track? (comma-separated list of the actual things)");
    candidates.push("Main actions — pick any: add new · mark done · view list · see who's next");
  }

  return candidates;
}

/** @deprecated Use clarityQuestionsForPrompt */
export const domainClarityQuestions = clarityQuestionsForPrompt;

export const BUILD_CLARITY_QUESTIONS = [
  "What do you track? (comma list)",
  "Main tap: add, mark done, or view list?",
  "How many people / how often? (short, e.g. 4 people, weekly)"
];

export const DISCOVERY_ANSWER_HINT = "Short answers work — lists, numbers, a few words.";

function splitListChunk(text: string): string[] {
  return text
    .split(/,|\band\b|\bor\b|·|\||\//)
    .map((part) => part.trim().replace(/^[-•]\s*/, ""))
    .filter((part) => part.length > 1 && part.length < 40 && !/^(the|a|an|to|for|with)$/i.test(part));
}

function extractListEntities(text: string): string[] {
  const entities: string[] = [];

  for (const line of text.split(/\n/)) {
    const trimmed = line.trim();
    if (trimmed.includes(",") && trimmed.length < 140) {
      entities.push(...splitListChunk(trimmed));
    }
  }

  for (const match of text.matchAll(/(?::| are | include | like | such as |track)\s*([^.!\n;]{4,140})/gi)) {
    entities.push(...splitListChunk(match[1]));
  }

  if (!entities.length && text.includes(",")) {
    entities.push(...splitListChunk(text));
  }

  return [...new Set(entities)].slice(0, 6);
}

function inferEntitiesFromPrompt(prompt: string, answers: string[]): string[] {
  const fromAnswers = extractListEntities(answers.join("\n"));
  if (fromAnswers.length) return fromAnswers.slice(0, 4);

  const fromPrompt = extractListEntities(prompt);
  if (fromPrompt.length) return fromPrompt;

  const core = prompt
    .replace(/^(make|build|create|need|want|i need|help me with)\s+(an?\s+)?(app(lication)?\s+)?(for|to)\s+/i, "")
    .trim();
  const label = core.split(/[.!?—-]/)[0]?.trim().slice(0, 36) || "workflow";
  return [`${label} entry`, `${label} history`];
}

function inferWorkflow(prompt: string, answers: string[]): string[] {
  const context = `${prompt}\n${answers.join("\n")}`.toLowerCase();
  const steps = [
    "Open the app and see current status at a glance on the main screen",
    "Complete the primary action and save the key details for that step",
    "Review history, totals, or what happens next without leaving the app"
  ];

  if (/(rotate|turn|whose|next person)/.test(context)) {
    steps[2] = "See whose turn is next or what's overdue";
  }
  if (/(remind|schedule|due|overdue)/.test(context)) {
    steps[0] = "Open the app and see what's due or overdue right now";
  }
  if (/(total|balance|owe|sum|price)/.test(context)) {
    steps[2] = "Review running totals or who owes what";
  }

  return steps;
}

function inferActions(prompt: string, answers: string[]): string[] {
  const context = `${prompt}\n${answers.join("\n")}`.toLowerCase();
  const actions: string[] = [];

  if (/(log|record|track|save|add|create|enter|submit|capture|note)/.test(context)) {
    actions.push("add or log an entry");
  }
  if (/(mark|complete|done|check off|toggle|finish)/.test(context)) {
    actions.push("mark an item complete or update status");
  }
  if (/(view|see|show|list|browse|history|review|rotate|turn|next)/.test(context)) {
    actions.push("view list or current status");
  }
  if (/(edit|update|change|adjust)/.test(context)) {
    actions.push("edit an existing entry");
  }
  if (actions.length < 2) actions.push("view current list", "add a new entry");

  return actions.slice(0, 4);
}

function inferTargetUser(prompt: string, answers: string[]): string {
  const context = `${prompt}\n${answers.join("\n")}`.toLowerCase();
  if (/\b(group|friend|roommate|family|team|club|crew|band|office|class|\d+\s+(people|roommates|friends))\b/.test(context)) {
    return "small group sharing a recurring workflow";
  }
  if (/\b(mom|dad|parent|child|baby|elderly|patient|client|customer)\b/.test(context)) {
    return "person caring for or serving someone else";
  }
  if (/\b(freelance|work|job|business|professional)\b/.test(context)) {
    return "person tracking work or business activity";
  }
  return "person who needs this workflow on their phone";
}

/** Last-resort requirements when AI synthesis fails — works for any prompt. */
export function synthesizeRequirementsFallback(
  prompt: string,
  answers: string[] = []
): ProductRequirements {
  const entities = inferEntitiesFromPrompt(prompt, answers);
  const workflow = inferWorkflow(prompt, answers);
  const actions = inferActions(prompt, answers);
  const targetUser = inferTargetUser(prompt, answers);
  const coreJob = prompt.length > 200 ? `${prompt.slice(0, 197)}…` : prompt;

  return productRequirementsSchema.parse({
    problem: prompt.slice(0, 280),
    targetUser,
    coreJob,
    primaryWorkflow: workflow,
    keyEntities: entities,
    mustHaveActions: actions,
    tone: "warm, practical, zero fluff",
    successCriteria: "Someone can complete the core job without confusion on first open",
    outOfScope: ["authentication", "payments", "social sharing", "push notifications"]
  });
}

/** Example terse answer for E2E — mirrors how real users reply. */
export function inferGenericDiscoveryAnswer(prompt: string): string {
  const lower = prompt.toLowerCase();
  if (/(chore|roommate|rotate|task)/.test(lower)) {
    return "kitchen, trash, bathroom, vacuum · 4 roommates · weekly · mark done";
  }
  if (/(wine|book|read)/.test(lower)) {
    return "name, vintage, rating, date opened";
  }
  if (/(poker|buy-in|owe)/.test(lower)) {
    return "$20 buy-in, rebuys ok, settle balances at end";
  }
  if (promptIsVague(prompt)) {
    return "track entries, mark done, view list · 3-5 people · weekly";
  }
  return "name, date, status, notes · add + mark done";
}
