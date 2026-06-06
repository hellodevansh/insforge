import assert from "node:assert/strict";
import test from "node:test";
import { appSpecSchema } from "@summon/contracts";
import { appSpec, productDNA } from "../spec";

test("baked AppSpec satisfies the validated Summon contract", () => {
  const parsed = appSpecSchema.parse(appSpec);
  assert.equal(parsed.metadata.name, "Our Friend Group Of");
  assert.equal(parsed.navigation.initialScreenId, "home");
  assert.equal(parsed.screens.length, 3);
});

test("product DNA is preserved alongside the spec", () => {
  assert.ok(productDNA.some((line) => /who chose dinner/i.test(line)));
});
