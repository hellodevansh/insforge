import assert from "node:assert/strict";
import test from "node:test";
import {
  completedRounds,
  lastPick,
  nextPicker,
  pickCount,
  recordPick,
  relativeTime,
  rotation,
} from "./logic";
import { initialState, reducer, seedMembers } from "./state";
import type { AppState, Pick } from "./types";

const members = seedMembers;
const at = (iso: string): string => new Date(iso).toISOString();

function stateWith(picks: Pick[]): AppState {
  return { members, picks };
}

test("a member who has never picked is up next", () => {
  // Seed data leaves Finn without a pick.
  assert.equal(nextPicker(initialState.members, initialState.picks)?.id, "finn");
});

test("with no history, the first configured member is next", () => {
  assert.equal(nextPicker(members, [])?.id, "ava");
});

test("once everyone has picked, the least-recent picker is next", () => {
  const picks: Pick[] = members.map((member, index) => ({
    id: `p-${member.id}`,
    memberId: member.id,
    place: "Somewhere",
    createdAt: at(`2024-01-0${index + 1}T19:00:00Z`),
  }));
  // Ava picked earliest (Jan 1), so Ava is next again.
  assert.equal(nextPicker(members, picks)?.id, "ava");
});

test("rotation lists never-picked members first, then oldest-first", () => {
  const picks: Pick[] = [
    { id: "a", memberId: "ben", place: "X", createdAt: at("2024-02-01T18:00:00Z") },
    { id: "b", memberId: "ava", place: "Y", createdAt: at("2024-01-01T18:00:00Z") },
  ];
  const order = rotation(members, picks).map((entry) => entry.member.id);
  // Never-picked (cora, diego, elise, finn in group order) lead, then Ava
  // (older) before Ben (newer).
  assert.deepEqual(order, ["cora", "diego", "elise", "finn", "ava", "ben"]);
});

test("lastPick returns the most recent record regardless of insertion order", () => {
  const picks: Pick[] = [
    { id: "old", memberId: "ava", place: "Old", createdAt: at("2024-01-01T18:00:00Z") },
    { id: "new", memberId: "ben", place: "New", createdAt: at("2024-03-01T18:00:00Z") },
    { id: "mid", memberId: "cora", place: "Mid", createdAt: at("2024-02-01T18:00:00Z") },
  ];
  assert.equal(lastPick(picks)?.id, "new");
  assert.equal(lastPick([]), null);
});

test("recordPick is pure and appends a normalized record", () => {
  const before = stateWith([]);
  const after = recordPick(before, {
    memberId: "finn",
    place: "  Sushi Bar  ",
    note: "  big group  ",
    id: "fixed",
    createdAt: at("2024-05-01T19:30:00Z"),
  });
  assert.equal(before.picks.length, 0, "input state is not mutated");
  assert.equal(after.picks.length, 1);
  assert.deepEqual(after.picks[0], {
    id: "fixed",
    memberId: "finn",
    place: "Sushi Bar",
    note: "big group",
    createdAt: at("2024-05-01T19:30:00Z"),
  });
  assert.equal(pickCount(after.picks, "finn"), 1);
});

test("recordPick rejects unknown members and blank places", () => {
  assert.throws(() => recordPick(stateWith([]), { memberId: "nobody", place: "X" }));
  assert.throws(() => recordPick(stateWith([]), { memberId: "ava", place: "   " }));
});

test("recording a pick advances the rotation to the next person", () => {
  const next = nextPicker(initialState.members, initialState.picks);
  assert.equal(next?.id, "finn");
  const advanced = reducer(initialState, {
    type: "record",
    input: { memberId: next!.id, place: "Dumpling House", id: "t1" },
  });
  // Finn just picked, so Finn should no longer be up next.
  assert.notEqual(nextPicker(advanced.members, advanced.picks)?.id, "finn");
});

test("completedRounds reflects the minimum picks across the group", () => {
  assert.equal(completedRounds(members, initialState.picks), 0);
  const everyoneOnce: Pick[] = members.map((member) => ({
    id: `r-${member.id}`,
    memberId: member.id,
    place: "Place",
    createdAt: at("2024-01-01T18:00:00Z"),
  }));
  assert.equal(completedRounds(members, everyoneOnce), 1);
});

test("relativeTime formats common ranges", () => {
  const now = Date.parse("2024-01-10T12:00:00Z");
  assert.equal(relativeTime("2024-01-10T11:59:40Z", now), "just now");
  assert.equal(relativeTime("2024-01-10T11:30:00Z", now), "30m ago");
  assert.equal(relativeTime("2024-01-10T09:00:00Z", now), "3h ago");
  assert.equal(relativeTime("2024-01-08T12:00:00Z", now), "2d ago");
  assert.equal(relativeTime("2024-01-01T12:00:00Z", now), "1w ago");
});

test("the reset action restores the seed state", () => {
  const dirty = reducer(initialState, {
    type: "record",
    input: { memberId: "ava", place: "Anywhere", id: "x" },
  });
  assert.equal(reducer(dirty, { type: "reset" }), initialState);
});
