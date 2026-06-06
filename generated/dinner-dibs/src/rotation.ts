import type { Member, Pick, RotationView } from "./types";

/**
 * The most recent pick (highest `at`), or null when nobody has picked yet.
 */
export function lastPick(picks: Pick[]): Pick | null {
  if (picks.length === 0) return null;
  return picks.reduce((latest, pick) => (pick.at > latest.at ? pick : latest));
}

/**
 * Fair rotation: the next picker is whoever has gone the longest without
 * picking. Members who have never picked come first. Ties are broken by the
 * member's join `order` so the rotation is stable and predictable.
 */
export function orderUpcoming(members: Member[], picks: Pick[]): Member[] {
  const lastPickAt = new Map<string, number>();
  for (const pick of picks) {
    const current = lastPickAt.get(pick.picker);
    if (current === undefined || pick.at > current) lastPickAt.set(pick.picker, pick.at);
  }
  return [...members].sort((a, b) => {
    const aAt = lastPickAt.get(a.name) ?? -1;
    const bAt = lastPickAt.get(b.name) ?? -1;
    if (aAt !== bAt) return aAt - bAt;
    return a.order - b.order;
  });
}

export function countsByName(members: Member[], picks: Pick[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const member of members) counts[member.name] = 0;
  for (const pick of picks) {
    counts[pick.picker] = (counts[pick.picker] ?? 0) + 1;
  }
  return counts;
}

export function rotation(members: Member[], picks: Pick[]): RotationView {
  const upcoming = orderUpcoming(members, picks);
  return {
    next: upcoming[0] ?? null,
    last: lastPick(picks),
    upcoming,
    countsByName: countsByName(members, picks)
  };
}
