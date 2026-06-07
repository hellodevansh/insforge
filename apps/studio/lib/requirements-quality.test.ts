import assert from "node:assert/strict";
import test from "node:test";
import {
  answerHasUsefulSignal,
  clarityQuestionsForPrompt,
  inferGenericDiscoveryAnswer,
  promptHasAmbiguitySignals,
  promptIsExplicitlyComplete,
  promptIsVague,
  synthesizeRequirementsFallback
} from "./requirements-quality";

test("vague prompts always need discovery", () => {
  assert.equal(promptIsVague("app for my book club"), true);
  assert.equal(promptIsVague("fitness tracker"), true);
  assert.equal(promptIsExplicitlyComplete("app for my book club"), false);
});

test("ambiguous-but-long prompts still need discovery", () => {
  const chore = "Roommate chore wheel with our actual tasks — not a generic list. Rotate turns, mark done, see what's overdue.";
  assert.equal(promptHasAmbiguitySignals(chore), true);
  assert.equal(promptIsExplicitlyComplete(chore), false);
});

test("specific unrelated prompts can skip discovery", () => {
  const wine = "Track my wine collection with name, vintage, region, rating, and date opened.";
  const freelance = "I'm a freelancer and need to log hours per client with project name, hours worked, and hourly rate.";
  assert.equal(promptIsExplicitlyComplete(wine), true);
  assert.equal(promptIsExplicitlyComplete(freelance), true);
});

test("clarity questions work without domain regex match", () => {
  const questions = clarityQuestionsForPrompt("Garage sale price tag helper for Saturday");
  assert.ok(questions.length >= 1);
  assert.ok(questions.some((question) => /comma|list|short|track/i.test(question)));
});

test("brief answers carry useful signal", () => {
  assert.equal(answerHasUsefulSignal("kitchen, trash, bathroom"), true);
  assert.equal(answerHasUsefulSignal("4 roommates weekly"), true);
  assert.equal(answerHasUsefulSignal("ok"), false);
});

test("fallback expands comma lists from terse answers", () => {
  const req = synthesizeRequirementsFallback("chore app", ["kitchen, trash, bathroom · 4 people · weekly"]);
  assert.ok(req.keyEntities.some((entity) => /kitchen|trash|bathroom/i.test(entity)));
});

test("fallback requirements work for arbitrary prompts", () => {
  const req = synthesizeRequirementsFallback("Medication reminder for my mom", [
    "Track pill name, time of day, and whether she took it. Main screen shows today's schedule."
  ]);
  assert.ok(req.keyEntities.length >= 1);
  assert.ok(!/^(items|entries)$/i.test(req.keyEntities[0] ?? ""));
  assert.ok(req.mustHaveActions.length >= 2);
});

test("generic discovery answer is terse", () => {
  const answer = inferGenericDiscoveryAnswer("Roommate chore wheel");
  assert.ok(answer.length < 80);
  assert.ok(answer.includes(","));
});
