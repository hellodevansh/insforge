import type { DinnerPick, Friend } from "./types";

// History is kept oldest -> newest, so the last element is the most recent pick.
export function lastPick(history: DinnerPick[]): DinnerPick | undefined {
  return history.length ? history[history.length - 1] : undefined;
}

export function friendById(roster: Friend[], id: string | undefined): Friend | undefined {
  if (!id) return undefined;
  return roster.find((friend) => friend.id === id);
}

// Whose turn is next. The rotation follows roster order: the person after the
// most recent picker. With no history, the first roster member is up. If the
// last picker is no longer on the roster, we fall back to the first member.
export function nextPicker(roster: Friend[], history: DinnerPick[]): Friend | undefined {
  if (!roster.length) return undefined;
  const last = lastPick(history);
  if (!last) return roster[0];
  const index = roster.findIndex((friend) => friend.id === last.pickerId);
  if (index === -1) return roster[0];
  return roster[(index + 1) % roster.length];
}

// The full upcoming order for the next round, starting from whoever is up next.
export function upcomingOrder(roster: Friend[], history: DinnerPick[]): Friend[] {
  const next = nextPicker(roster, history);
  if (!next) return [];
  const start = roster.findIndex((friend) => friend.id === next.id);
  return roster.map((_, offset) => roster[(start + offset) % roster.length]);
}

export type PickCount = { friend: Friend; count: number };

// How many times each friend has chosen dinner, preserving roster order.
export function pickCounts(roster: Friend[], history: DinnerPick[]): PickCount[] {
  return roster.map((friend) => ({
    friend,
    count: history.filter((pick) => pick.pickerId === friend.id).length
  }));
}

// Whole days elapsed since the most recent dinner pick.
export function daysSinceLastPick(history: DinnerPick[], now: Date = new Date()): number | undefined {
  const last = lastPick(history);
  if (!last) return undefined;
  const elapsed = now.getTime() - new Date(last.date).getTime();
  return Math.max(0, Math.floor(elapsed / 86_400_000));
}

let pickCounter = 0;

function createPickId(): string {
  pickCounter += 1;
  return `pick-${Date.now().toString(36)}-${pickCounter}`;
}

// Append a new pick to history, returning a new array (immutable update).
export function recordPick(
  history: DinnerPick[],
  input: { pickerId: string; place: string; note?: string; date?: string }
): DinnerPick[] {
  const place = input.place.trim();
  const note = input.note?.trim();
  const pick: DinnerPick = {
    id: createPickId(),
    pickerId: input.pickerId,
    place: place || "Dinner",
    note: note ? note : undefined,
    date: input.date ?? new Date().toISOString()
  };
  return [...history, pick];
}
