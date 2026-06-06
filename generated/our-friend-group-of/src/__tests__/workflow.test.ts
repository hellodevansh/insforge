import assert from "node:assert/strict";
import test from "node:test";
import {
  countRecords,
  createRecord,
  resolveBinding,
  seedRecords,
  toggleField,
  whoseTurn
} from "../logic";
import { appSpec } from "../spec";

test("seed data hydrates the items collection", () => {
  const records = seedRecords(appSpec);
  assert.equal(countRecords(records, "items"), 2);
});

test("createRecord appends a new item without mutating the input", () => {
  const records = seedRecords(appSpec);
  const next = createRecord(records, "items", { title: "Pizza night", score: 7, done: false });
  assert.equal(countRecords(records, "items"), 2);
  assert.equal(countRecords(next, "items"), 3);
  assert.equal(next[next.length - 1].data.title, "Pizza night");
});

test("toggleField flips the done flag on the targeted record only", () => {
  const records = seedRecords(appSpec);
  const target = records[0];
  const next = toggleField(records, "items", target.id, "done");
  assert.equal(next[0].data.done, true);
  assert.equal(next[1].data.done, false);
  assert.equal(records[0].data.done, false);
});

test("resolveBinding fills the {{collections.items.count}} stat", () => {
  const records = seedRecords(appSpec);
  assert.equal(resolveBinding("{{collections.items.count}}", records), "2");
});

test("whoseTurn rotates through the group and tracks the last picker", () => {
  const group = ["Ava", "Ben", "Cleo", "Dev", "Esme", "Finn"];
  assert.deepEqual(whoseTurn(group, []), { lastPicker: null, nextPicker: "Ava" });
  assert.deepEqual(whoseTurn(group, ["Ava"]), { lastPicker: "Ava", nextPicker: "Ben" });
  assert.deepEqual(whoseTurn(group, ["Ava", "Finn"]), { lastPicker: "Finn", nextPicker: "Ava" });
});
