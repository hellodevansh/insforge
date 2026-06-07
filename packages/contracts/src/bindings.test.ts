import assert from "node:assert/strict";
import test from "node:test";
import {
  hasAnyBinding,
  hasInvalidBindings,
  hasUnsupportedCopyBinding,
  isValidStatBinding,
  resolveBindings,
  sanitizeCopyField,
  sanitizeSpecCopy
} from "./bindings";

test("detects field-index bindings as invalid", () => {
  assert.equal(hasInvalidBindings("Turn for {{collections.chores.0.name}}"), true);
  assert.equal(hasInvalidBindings("{{collections.chores.first.dueDate}}"), true);
  assert.equal(hasInvalidBindings("{{collections.chores.count}}"), false);
});

test("copy fields reject any template syntax", () => {
  assert.equal(hasUnsupportedCopyBinding("You have {{collections.chores.count}} left"), true);
  assert.equal(hasUnsupportedCopyBinding("All clear for now."), false);
});

test("stat values allow only count bindings", () => {
  assert.equal(isValidStatBinding("{{collections.chores.count}}"), true);
  assert.equal(isValidStatBinding(3), true);
  assert.equal(isValidStatBinding("{{collections.chores.0.name}}"), false);
  assert.equal(isValidStatBinding("{{collections.chores.first.name}}"), false);
});

test("resolveBindings strips broken field bindings", () => {
  assert.equal(resolveBindings("{{collections.chores.0.name}}", []), "");
  assert.equal(
    resolveBindings("It's your turn for {{collections.chores.0.name}}!", []),
    "It's your turn for!"
  );
});

test("sanitizeSpecCopy replaces invalid bindings with fallback", () => {
  assert.equal(
    sanitizeSpecCopy("Turn for {{collections.chores.0.name}}", "All clear."),
    "All clear."
  );
  assert.equal(sanitizeCopyField("{{collections.x.count}}", "Nothing yet."), "Nothing yet.");
});
