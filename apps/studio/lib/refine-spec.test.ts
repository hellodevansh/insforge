import assert from "node:assert/strict";
import test from "node:test";
import { fixtureSpecs } from "@summon/contracts";
import {
  applyDeterministicTransform,
  mergeRefinedSpec,
  parseTransformIntent,
  transformWasApplied
} from "./refine-spec";

test("parseTransformIntent parses add field requests", () => {
  const intent = parseTransformIntent("Add a note field for where we ate");
  assert.equal(intent.addFields.some((field) => field.id === "note"), true);
});

test("parseTransformIntent parses history tab and bolder hero", () => {
  const intent = parseTransformIntent("Make the hero bolder and add a history tab");
  assert.equal(intent.bolderHero, true);
  assert.equal(intent.addHistoryTab, true);
});

test("applyDeterministicTransform adds a note field", () => {
  const prior = fixtureSpecs.plants;
  const next = applyDeterministicTransform(prior, parseTransformIntent("Add a notes field"));
  assert.equal(next.collections[0].fields.some((field) => field.id === "notes"), true);
});

test("applyDeterministicTransform adds history screen and tab", () => {
  const prior = fixtureSpecs.plants;
  const next = applyDeterministicTransform(prior, parseTransformIntent("add a history tab"));
  assert.equal(next.screens.some((screen) => screen.id === "history"), true);
  assert.equal(next.navigation.tabs?.some((tab) => tab.screenId === "history"), true);
});

test("mergeRefinedSpec keeps prior theme unless color change requested", () => {
  const prior = fixtureSpecs.plants;
  const generated = structuredClone(prior);
  generated.theme = { ...prior.theme, primary: "#FF0000" };
  generated.collections[0].fields.push({
    id: "rating",
    label: "Rating",
    type: "number",
    required: false
  });
  const merged = mergeRefinedSpec(prior, generated, "Add a rating field");
  assert.equal(merged.theme.primary, prior.theme.primary);
  assert.equal(merged.collections[0].fields.some((field) => field.id === "rating"), true);
});

test("transformWasApplied reports missing field", () => {
  const prior = fixtureSpecs.plants;
  const intent = parseTransformIntent("Add a reminder field");
  const miss = transformWasApplied(prior, prior, intent);
  assert.match(miss ?? "", /missing field/);
});
