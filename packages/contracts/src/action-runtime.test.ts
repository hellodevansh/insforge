import assert from "node:assert/strict";
import test from "node:test";
import { applyRecordAction, resolveRecordTapAction, resolveScreenId, sanitizeRecordPayload } from "./action-runtime";
import { fixtureSpecs } from "./index";

test("resolveScreenId falls back when screen missing", () => {
  const spec = fixtureSpecs.plants;
  assert.equal(resolveScreenId(spec, "missing"), spec.navigation.initialScreenId);
});

test("sanitizeRecordPayload coerces field types", () => {
  const data = sanitizeRecordPayload(
    {
      fields: [
        { id: "name", type: "text", required: true },
        { id: "water", type: "number" },
        { id: "done", type: "boolean" }
      ]
    },
    { name: "  Fern  ", water: "", done: true }
  );
  assert.equal(data.name, "Fern");
  assert.equal(data.water, 0);
  assert.equal(data.done, true);
});

test("applyRecordAction creates and toggles records", () => {
  const spec = fixtureSpecs.plants;
  const create = applyRecordAction([], {
    id: "addPlant",
    type: "createRecord",
    collection: "plants"
  }, { name: "Fern", mood: "Thirsty", water: 3 }, spec);
  assert.equal(create.length, 1);

  const toggled = applyRecordAction(create, {
    id: "toggle",
    type: "toggleField",
    collection: "plants",
    field: "water"
  }, { recordId: create[0]!.id }, spec);
  assert.notEqual(toggled[0]!.data.water, create[0]!.data.water);
});

test("resolveRecordTapAction finds or synthesizes toggle", () => {
  const spec = fixtureSpecs.plants;
  assert.equal(resolveRecordTapAction(spec, "plants")?.type, undefined);
  const withBool = {
    ...spec,
    collections: [{
      ...spec.collections[0]!,
      fields: [...spec.collections[0]!.fields, { id: "done", label: "Done", type: "boolean" as const, required: false }]
    }]
  };
  assert.equal(resolveRecordTapAction(withBool, "plants")?.field, "done");
});
