import { z } from "zod";

export const productRequirementsSchema = z.object({
  problem: z.string().min(1).max(300),
  targetUser: z.string().min(1).max(160),
  coreJob: z.string().min(1).max(200),
  primaryWorkflow: z.array(z.string()).min(2).max(6),
  keyEntities: z.array(z.string()).min(1).max(5),
  mustHaveActions: z.array(z.string()).min(1).max(8),
  tone: z.string().min(1).max(120),
  successCriteria: z.string().min(1).max(240),
  outOfScope: z.array(z.string()).max(6).default([])
});

export type ProductRequirements = z.infer<typeof productRequirementsSchema>;

export type InterviewTurn = {
  questions: string[];
  answer: string;
  answeredAt: string;
};

export type DiscoveryState = {
  complete: boolean;
  requirements?: ProductRequirements;
  summary?: string;
  turns: InterviewTurn[];
  currentQuestions: string[];
};

export function formatRequirementsForGeneration(prompt: string, requirements: ProductRequirements) {
  return `Original idea: ${prompt}

## Locked product requirements (build ONLY this — do not invent unrelated features)

Problem: ${requirements.problem}
Target user: ${requirements.targetUser}
Core job (one sentence): ${requirements.coreJob}
Tone: ${requirements.tone}
Success criteria: ${requirements.successCriteria}

Primary workflow (implement each step as a real screen + action):
${requirements.primaryWorkflow.map((step, i) => `${i + 1}. ${step}`).join("\n")}

Data the user tracks (collections — use these exact concepts in collection ids/labels/fields):
${requirements.keyEntities.map((e) => `- ${e}`).join("\n")}

Required user actions (every button/form must map to one of these):
${requirements.mustHaveActions.map((a) => `- ${a}`).join("\n")}

Build checklist (reject your own output if any fail):
- Home screen shows status AND a clear next action (list, stat, form, or button)
- Every entity above has a recordList or form wired to a collection
- Every required action above has a working createRecord/updateRecord or navigate
- No {{...}} in body, title, or emptyText — only {{collections.id.count}} on stat.value
- seedData must be {} — user creates their own data

Explicitly out of scope (do NOT build):
${requirements.outOfScope.length ? requirements.outOfScope.map((x) => `- ${x}`).join("\n") : "- None stated"}`;
}

export function discoveryAnswerText(state: DiscoveryState) {
  return state.turns
    .map((turn) => `Q: ${turn.questions.join(" | ")}\nA: ${turn.answer}`)
    .join("\n\n");
}
