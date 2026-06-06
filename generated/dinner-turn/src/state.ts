import { recordPick, type RecordPickInput } from "./logic";
import type { AppState, Member, Pick } from "./types";

// The friend group of six from the captured Product DNA.
export const seedMembers: Member[] = [
  { id: "ava", name: "Ava", emoji: "🦊" },
  { id: "ben", name: "Ben", emoji: "🐻" },
  { id: "cora", name: "Cora", emoji: "🦉" },
  { id: "diego", name: "Diego", emoji: "🐯" },
  { id: "elise", name: "Elise", emoji: "🦄" },
  { id: "finn", name: "Finn", emoji: "🐧" },
];

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY).toISOString();

// A little history so "who picked last" and "whose turn next" are meaningful on
// first launch. Finn has never picked, so the rotation surfaces Finn as next.
export const seedPicks: Pick[] = [
  { id: "seed-1", memberId: "ava", place: "Pho House", note: "Rainy-night noodles.", createdAt: daysAgo(14) },
  { id: "seed-2", memberId: "ben", place: "El Taco Cart", note: "Best al pastor in town.", createdAt: daysAgo(11) },
  { id: "seed-3", memberId: "cora", place: "Pizza Nova", createdAt: daysAgo(8) },
  { id: "seed-4", memberId: "diego", place: "Ramen-Ya", note: "Spicy miso, extra egg.", createdAt: daysAgo(5) },
  { id: "seed-5", memberId: "elise", place: "Green Bowl", note: "Everyone needed a salad.", createdAt: daysAgo(2) },
];

export const initialState: AppState = {
  members: seedMembers,
  picks: seedPicks,
};

export type Action =
  | { type: "record"; input: RecordPickInput }
  | { type: "reset" };

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "record":
      return recordPick(state, action.input);
    case "reset":
      return initialState;
    default:
      return state;
  }
}
