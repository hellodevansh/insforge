import type { DinnerPick, Friend } from "./types";

// The friend group of six. Roster order defines the fair rotation.
export const roster: Friend[] = [
  { id: "ava", name: "Ava", emoji: "🦊" },
  { id: "ben", name: "Ben", emoji: "🐻" },
  { id: "chloe", name: "Chloe", emoji: "🦉" },
  { id: "diego", name: "Diego", emoji: "🐯" },
  { id: "emma", name: "Emma", emoji: "🦋" },
  { id: "finn", name: "Finn", emoji: "🐢" }
];

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
}

// Seed history, ordered oldest -> newest. The most recent pick is Diego,
// so the next turn lands on Emma.
export const seedHistory: DinnerPick[] = [
  { id: "seed-ava", pickerId: "ava", place: "Noodle House", note: "Group favourite", date: daysAgo(28) },
  { id: "seed-ben", pickerId: "ben", place: "Taco Tuesday", date: daysAgo(21) },
  { id: "seed-chloe", pickerId: "chloe", place: "Sushi Garden", note: "Chloe's birthday", date: daysAgo(14) },
  { id: "seed-diego", pickerId: "diego", place: "Pizza Forno", note: "A bit too greasy", date: daysAgo(7) }
];
