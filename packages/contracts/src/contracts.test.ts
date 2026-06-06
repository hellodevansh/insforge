import assert from "node:assert/strict";
import test from "node:test";
import { appSpecSchema, fixtureSpecs } from "./index";

test("fixture specs satisfy the runtime contract", () => {
  assert.equal(appSpecSchema.parse(fixtureSpecs.plants).metadata.name, "Leaf Me Alone");
});

test("arbitrary components are rejected", () => {
  const invalid = structuredClone(fixtureSpecs.plants) as any;
  invalid.screens[0].components[0].type = "executeJavaScript";
  assert.equal(appSpecSchema.safeParse(invalid).success, false);
});
