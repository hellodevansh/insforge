import assert from "node:assert/strict";
import test from "node:test";
import { nextPicker } from "../store";
import type { Diner } from "../types";

const diners: Diner[] = [
  { id: "alex", name: "Alex", picks: 3, lastPick: "Sushi Palace" },
  { id: "jordan", name: "Jordan", picks: 2, lastPick: "Taco Joint" },
  { id: "sam", name: "Sam", picks: 4, lastPick: "Pizza Corner" },
  { id: "riley", name: "Riley", picks: 2, lastPick: "Thai Garden" },
  { id: "casey", name: "Casey", picks: 3, lastPick: "Burger Barn" },
  { id: "morgan", name: "Morgan", picks: 1, lastPick: "Pasta House" },
];

test("nextPicker returns the diner with fewest picks", () => {
  const next = nextPicker(diners);
  assert.equal(next?.name, "Morgan");
  assert.equal(next?.picks, 1);
});

test("nextPicker returns undefined for empty list", () => {
  assert.equal(nextPicker([]), undefined);
});

test("nextPicker picks first when tied", () => {
  const tied: Diner[] = [
    { id: "a", name: "A", picks: 2, lastPick: "" },
    { id: "b", name: "B", picks: 2, lastPick: "" },
  ];
  const next = nextPicker(tied);
  assert.equal(next?.id, "a");
});
