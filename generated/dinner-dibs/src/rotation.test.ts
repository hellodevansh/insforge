import assert from "node:assert/strict";
import test from "node:test";
import { seedMembers, seedPicks } from "./data";
import { countsByName, lastPick, orderUpcoming, rotation } from "./rotation";
import type { Member, Pick } from "./types";

const members: Member[] = seedMembers;

test("lastPick returns the most recent pick by sequence", () => {
  assert.equal(lastPick(seedPicks)?.picker, "Cara");
  assert.equal(lastPick([]), null);
});

test("members who have never picked are first, ordered by join order", () => {
  const upcoming = orderUpcoming(members, seedPicks).map((m) => m.name);
  // Ana, Ben, Cara have picked; Dev, Esha, Finn have not.
  assert.deepEqual(upcoming, ["Dev", "Esha", "Finn", "Ana", "Ben", "Cara"]);
});

test("rotation surfaces next picker and who picked last", () => {
  const view = rotation(members, seedPicks);
  assert.equal(view.next?.name, "Dev");
  assert.equal(view.last?.picker, "Cara");
});

test("logging a pick advances the rotation fairly", () => {
  const picks: Pick[] = [...seedPicks, { id: "p4", picker: "Dev", meal: "Pizza", at: 4 }];
  const view = rotation(members, picks);
  assert.equal(view.next?.name, "Esha");
  assert.equal(view.last?.picker, "Dev");
});

test("after a full round the longest-waiting member is next", () => {
  const picks: Pick[] = [
    { id: "a", picker: "Ana", meal: "1", at: 1 },
    { id: "b", picker: "Ben", meal: "2", at: 2 },
    { id: "c", picker: "Cara", meal: "3", at: 3 },
    { id: "d", picker: "Dev", meal: "4", at: 4 },
    { id: "e", picker: "Esha", meal: "5", at: 5 },
    { id: "f", picker: "Finn", meal: "6", at: 6 }
  ];
  assert.equal(rotation(members, picks).next?.name, "Ana");
});

test("counts tally picks per friend", () => {
  const counts = countsByName(members, seedPicks);
  assert.equal(counts.Ana, 1);
  assert.equal(counts.Dev, 0);
});
