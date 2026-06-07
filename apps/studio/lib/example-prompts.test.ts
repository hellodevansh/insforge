import assert from "node:assert/strict";
import test from "node:test";
import { pickSessionExamples, sportsExamplePrompts } from "./example-prompts";

test("pickSessionExamples always includes Saturday lineup", () => {
  for (const seed of ["ember", "tide", "volt", "rose", "test-1", "test-2"]) {
    const examples = pickSessionExamples(seed, 6);
    assert.equal(examples[0].title, "Saturday lineup");
    assert.equal(examples.length, 6);
  }
});

test("sports prompts cover lineup and team logistics", () => {
  assert.equal(sportsExamplePrompts.length >= 5, true);
  assert.match(sportsExamplePrompts[0].prompt, /lineup|position|subs/i);
});
