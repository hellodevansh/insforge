import assert from "node:assert/strict";
import test from "node:test";
import type { DinnerPick, Friend } from "../types";
import {
  daysSinceLastPick,
  lastPick,
  nextPicker,
  pickCounts,
  recordPick,
  upcomingOrder
} from "../rotation";

const roster: Friend[] = [
  { id: "ava", name: "Ava", emoji: "🦊" },
  { id: "ben", name: "Ben", emoji: "🐻" },
  { id: "chloe", name: "Chloe", emoji: "🦉" }
];

function pick(pickerId: string, place: string): DinnerPick {
  return { id: `${pickerId}-${place}`, pickerId, place, date: new Date().toISOString() };
}

test("with no history the first roster member is up next", () => {
  assert.equal(lastPick([]), undefined);
  assert.equal(nextPicker(roster, [])?.id, "ava");
});

test("next turn is the roster member after the most recent picker", () => {
  const history = [pick("ava", "Noodles")];
  assert.equal(lastPick(history)?.pickerId, "ava");
  assert.equal(nextPicker(roster, history)?.id, "ben");
});

test("rotation wraps around to the start of the roster", () => {
  const history = [pick("ava", "A"), pick("ben", "B"), pick("chloe", "C")];
  assert.equal(nextPicker(roster, history)?.id, "ava");
});

test("upcoming order starts from whoever is next and covers everyone once", () => {
  const order = upcomingOrder(roster, [pick("ava", "A")]);
  assert.deepEqual(order.map((friend) => friend.id), ["ben", "chloe", "ava"]);
});

test("recording a pick advances the rotation and is immutable", () => {
  const history: DinnerPick[] = [];
  const updated = recordPick(history, { pickerId: "ava", place: "Ramen Bar" });
  assert.equal(history.length, 0);
  assert.equal(updated.length, 1);
  assert.equal(updated[0].place, "Ramen Bar");
  assert.equal(nextPicker(roster, updated)?.id, "ben");
});

test("recording trims input and drops empty notes", () => {
  const updated = recordPick([], { pickerId: "ben", place: "  Tacos  ", note: "   " });
  assert.equal(updated[0].place, "Tacos");
  assert.equal(updated[0].note, undefined);
});

test("pick counts track fairness per friend in roster order", () => {
  const history = [pick("ava", "A"), pick("ava", "B"), pick("chloe", "C")];
  const counts = pickCounts(roster, history);
  assert.deepEqual(
    counts.map((entry) => [entry.friend.id, entry.count]),
    [["ava", 2], ["ben", 0], ["chloe", 1]]
  );
});

test("days since last pick reflects elapsed time", () => {
  const now = new Date("2024-01-10T00:00:00.000Z");
  const history = [{ id: "x", pickerId: "ava", place: "A", date: "2024-01-07T00:00:00.000Z" }];
  assert.equal(daysSinceLastPick(history, now), 3);
  assert.equal(daysSinceLastPick([], now), undefined);
});
