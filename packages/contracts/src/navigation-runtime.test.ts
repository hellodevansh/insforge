import assert from "node:assert/strict";
import test from "node:test";
import { fixtureSpecs } from "./index";
import {
  canNavigateBack,
  nextNavigationStack,
  popNavigationStack,
  screensNeedingBackButton,
  stackAfterCreateRecord
} from "./navigation-runtime";

test("canNavigateBack is false on home and tab screens", () => {
  const spec = fixtureSpecs.plants;
  assert.equal(canNavigateBack(spec, spec.navigation.initialScreenId), false);
  assert.equal(canNavigateBack(spec, "add"), false);
  assert.equal(canNavigateBack(spec, "compose", ["home"]), true);
});

test("nextNavigationStack tracks depth and clears on tab switch", () => {
  const spec = {
    ...fixtureSpecs.plants,
    navigation: {
      type: "tabs" as const,
      initialScreenId: "home",
      tabs: [
        { screenId: "home", label: "Garden", icon: "🌱" },
        { screenId: "log", label: "Log", icon: "📝" }
      ]
    },
    screens: [
      ...fixtureSpecs.plants.screens,
      {
        id: "add",
        title: "Add plant",
        components: [{ id: "add_form", type: "form" as const, collection: "plants", actionId: "create_plants", fields: ["name"] }]
      }
    ]
  };

  const stack = nextNavigationStack(spec, [], "home", "add");
  assert.deepEqual(stack, ["home"]);
  assert.deepEqual(nextNavigationStack(spec, stack, "add", "home"), []);
  assert.deepEqual(nextNavigationStack(spec, stack, "add", "log"), []);
});

test("popNavigationStack returns previous screen", () => {
  const popped = popNavigationStack(["home", "add"]);
  assert.equal(popped.target, "add");
  assert.deepEqual(popped.stack, ["home"]);
});

test("stackAfterCreateRecord keeps home as back target", () => {
  const spec = fixtureSpecs.plants;
  assert.deepEqual(stackAfterCreateRecord(spec), [spec.navigation.initialScreenId]);
});

test("screensNeedingBackButton finds orphan stack screens", () => {
  const spec = {
    ...fixtureSpecs.plants,
    navigation: {
      type: "tabs" as const,
      initialScreenId: "home",
      tabs: [{ screenId: "home", label: "Garden", icon: "🌱" }]
    },
    screens: [
      ...fixtureSpecs.plants.screens.filter((screen) => screen.id !== "add"),
      { id: "compose", title: "Compose", components: [{ id: "f", type: "form" as const, collection: "plants", actionId: "addPlant", fields: ["name"] }] }
    ]
  };
  assert.ok(screensNeedingBackButton(spec).includes("compose"));
});
