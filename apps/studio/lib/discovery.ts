import {
  type DiscoveryState,
  type InterviewTurn,
  type ProductRequirements
} from "@summon/contracts";
import { DISCOVERY_SCHEMA_HINT, discoveryModel, generateJSON } from "./ai";
import {
  BUILD_CLARITY_QUESTIONS,
  answerHasUsefulSignal,
  clarityQuestionsForPrompt,
  parseRequirements,
  promptIsExplicitlyComplete,
  promptNeedsMoreDiscovery,
  requirementsBuildGap,
  synthesizeRequirementsFallback
} from "./requirements-quality";

const DISCOVERY_SYSTEM = `You are Summon — a product manager who ships apps people actually use daily.

Goal: lock requirements clear enough to build a WORKING app. The user should answer in SHORT form — you expand and infer the rest.

ESSENTIAL before build (you infer these from prompt + brief answers):
1. Core job — one sentence
2. Primary workflow — 2–4 steps (open → act → see result)
3. Key entities — specific nouns from their domain — NEVER "items", "entries", "data"
4. Must-have actions — add, mark done, view list, etc.

QUESTION STYLE — critical:
- Ask questions answerable in a few words or a comma list
- GOOD: "Which tasks? (e.g. kitchen, trash, bathroom)" · "How many people? (number)" · "Mark done, or view only?"
- BAD: "Walk me through the core loop" · "Describe the main screen in detail" · multi-part essays
- Max 2 questions per turn. Prefer 1 combined question when possible.
- Tell them short answers are fine in the question itself when helpful

INFERENCE — critical:
- Expand terse answers: "kitchen, trash, 4 people, weekly" → full workflow, entities, actions
- Combine prompt + answers — never ask for info already implied
- A 10-word answer can be enough to build if the prompt had context

NEVER ask about: visual design, colors, fonts, marketing, signup, platforms.

Return ONLY valid JSON.`;

export const discoveryAssessmentSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    complete: { type: "boolean" },
    questions: { type: "array", items: { type: "string" } },
    summary: { type: "string" },
    requirements: {
      type: "object",
      additionalProperties: false,
      properties: {
        problem: { type: "string" },
        targetUser: { type: "string" },
        coreJob: { type: "string" },
        primaryWorkflow: { type: "array", items: { type: "string" } },
        keyEntities: { type: "array", items: { type: "string" } },
        mustHaveActions: { type: "array", items: { type: "string" } },
        tone: { type: "string" },
        successCriteria: { type: "string" },
        outOfScope: { type: "array", items: { type: "string" } }
      },
      required: [
        "problem",
        "targetUser",
        "coreJob",
        "primaryWorkflow",
        "keyEntities",
        "mustHaveActions",
        "tone",
        "successCriteria",
        "outOfScope"
      ]
    }
  },
  required: ["complete", "questions"]
} as const;

export const MAX_ESSENTIAL_QUESTIONS = 8;
const MAX_QUESTIONS_PER_TURN = 2;

function conversationBlock(prompt: string, turns: InterviewTurn[]) {
  const history = turns.length
    ? turns.map((t, i) => `Turn ${i + 1}:\nQuestions: ${t.questions.map((q) => `- ${q}`).join("\n")}\nAnswer: ${t.answer}`).join("\n\n")
    : "No follow-up yet.";
  return `Product idea: "${prompt}"

${history}`;
}

function questionsAsked(turns: InterviewTurn[]): number {
  return turns.reduce((total, turn) => total + turn.questions.length, 0);
}

function capQuestions(questions: string[], turns: InterviewTurn[]): string[] {
  const remaining = MAX_ESSENTIAL_QUESTIONS - questionsAsked(turns);
  if (remaining <= 0) return [];
  return questions.filter(Boolean).slice(0, Math.min(MAX_QUESTIONS_PER_TURN, remaining));
}

type Assessment = {
  complete: boolean;
  questions: string[];
  summary?: string;
  requirements?: ProductRequirements;
};

function finalizeRequirements(result: Assessment, turns: InterviewTurn[]): DiscoveryState | undefined {
  const requirements = parseRequirements(result.requirements);
  if (!requirements) return undefined;
  return {
    complete: true,
    turns,
    currentQuestions: [],
    requirements,
    summary: result.summary ?? requirements.coreJob
  };
}

function shouldAskBeforeBuild(prompt: string, requirements: ProductRequirements, turns: InterviewTurn[]): boolean {
  if (questionsAsked(turns) >= 2) return false;
  if (
    promptIsExplicitlyComplete(prompt)
    && questionsAsked(turns) === 0
    && !requirementsBuildGap(requirements)
  ) {
    return false;
  }
  if (questionsAsked(turns) < 1) return true;
  if (promptNeedsMoreDiscovery(prompt)) return true;
  return requirementsBuildGap(requirements) !== null;
}

function clarityQuestions(prompt: string, turns: InterviewTurn[], gap?: string | null): string[] {
  return capQuestions(clarityQuestionsForPrompt(prompt, gap), turns);
}

async function forceComplete(prompt: string, turns: InterviewTurn[]): Promise<DiscoveryState> {
  const forced = await generateJSON<Assessment>(
    `${conversationBlock(prompt, turns)}

Synthesize complete requirements from the prompt and all answers. Expand terse answers into specific keyEntities and primaryWorkflow. complete:true, questions:[].`,
    DISCOVERY_SCHEMA_HINT,
    DISCOVERY_SYSTEM,
    { maxTokens: 1536, timeoutMs: 45_000, model: discoveryModel() }
  );
  const done = forced ? finalizeRequirements(forced, turns) : undefined;
  if (done) return done;

  const fallbackReq = synthesizeRequirementsFallback(prompt, turns.map((turn) => turn.answer));
  return {
    complete: true,
    turns,
    currentQuestions: [],
    requirements: fallbackReq,
    summary: fallbackReq.coreJob.slice(0, 120)
  };
}

export async function startDiscovery(prompt: string): Promise<DiscoveryState> {
  if (promptIsExplicitlyComplete(prompt)) {
    return forceComplete(prompt, []);
  }

  const preferQuestions = promptNeedsMoreDiscovery(prompt);

  const result = await generateJSON<Assessment>(
    `${conversationBlock(prompt, [])}

${preferQuestions
  ? "Prompt needs clarification. complete:false, ask 1–2 SHORT questions (comma-list or few-word answers). Example format: 'Which X? (a, b, c)'"
  : "If workflow AND entities are clear from the prompt, complete:true. Otherwise ask 1 short question."}`,
    DISCOVERY_SCHEMA_HINT,
    DISCOVERY_SYSTEM,
    { maxTokens: 1536, timeoutMs: 45_000, model: discoveryModel() }
  );

  if (result?.complete) {
    const done = finalizeRequirements(result, []);
    if (done?.requirements) {
      if (shouldAskBeforeBuild(prompt, done.requirements, [])) {
        const gap = requirementsBuildGap(done.requirements);
        const questions = clarityQuestions(prompt, [], gap);
        if (questions.length) {
          return { complete: false, turns: [], currentQuestions: questions };
        }
      }
      return done;
    }
  }

  const questions = capQuestions(result?.questions ?? [], []);
  if (questions.length) {
    return { complete: false, turns: [], currentQuestions: questions };
  }

  return { complete: false, turns: [], currentQuestions: clarityQuestions(prompt, []) };
}

export async function continueDiscovery(
  prompt: string,
  state: DiscoveryState,
  answer: string
): Promise<DiscoveryState> {
  const trimmed = answer.trim();
  if (!trimmed) throw new Error("Please answer before continuing.");

  const turns: InterviewTurn[] = [
    ...state.turns,
    {
      questions: state.currentQuestions,
      answer: trimmed,
      answeredAt: new Date().toISOString()
    }
  ];

  const asked = questionsAsked(turns);
  const shouldLockNow =
    (promptIsExplicitlyComplete(prompt) && turns.length >= 1)
    || (turns.length >= 1 && answerHasUsefulSignal(trimmed))
    || turns.length >= 2
    || asked >= MAX_ESSENTIAL_QUESTIONS;

  if (shouldLockNow || asked >= MAX_ESSENTIAL_QUESTIONS) {
    return forceComplete(prompt, turns);
  }

  const result = await generateJSON<Assessment>(
    `${conversationBlock(prompt, turns)}

Update requirements from the latest answer. Expand brief answers — complete:true when you can infer workflow, keyEntities, and mustHaveActions.`,
    DISCOVERY_SCHEMA_HINT,
    DISCOVERY_SYSTEM,
    { maxTokens: 1536, timeoutMs: 45_000, model: discoveryModel() }
  );

  if (result?.complete) {
    const done = finalizeRequirements(result, turns);
    if (done?.requirements) {
      if (!shouldAskBeforeBuild(prompt, done.requirements, turns)) return done;
      const gap = requirementsBuildGap(done.requirements);
      const questions = clarityQuestions(prompt, turns, gap);
      if (questions.length && asked < MAX_ESSENTIAL_QUESTIONS && turns.length < 2) {
        return { complete: false, turns, currentQuestions: questions };
      }
      return done;
    }
  }

  const questions = capQuestions(result?.questions ?? [], turns);
  if (questions.length && turns.length < 2 && asked < MAX_ESSENTIAL_QUESTIONS) {
    return { complete: false, turns, currentQuestions: questions };
  }

  return forceComplete(prompt, turns);
}

export function reopenDiscoveryAfterBuildFailure(state: DiscoveryState | undefined): DiscoveryState {
  const turns = state?.turns ?? [];
  return {
    complete: false,
    turns,
    currentQuestions: capQuestions([
      "What do you track? (comma list) · main action: add or mark done?",
      ...BUILD_CLARITY_QUESTIONS
    ], turns),
    requirements: state?.requirements,
    summary: state?.summary
  };
}

export function emptyDiscovery(): DiscoveryState {
  return { complete: false, turns: [], currentQuestions: [] };
}

export function discoveryProgress(state: DiscoveryState): { asked: number; max: number } {
  const asked = questionsAsked(state.turns) + (state.complete ? 0 : state.currentQuestions.length);
  return { asked: Math.min(asked, MAX_ESSENTIAL_QUESTIONS), max: MAX_ESSENTIAL_QUESTIONS };
}
