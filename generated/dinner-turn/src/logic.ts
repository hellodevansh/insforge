import type { AppState, Member, Pick, RotationEntry } from "./types";

/**
 * Core, framework-free rules for the dinner rotation.
 *
 * Product DNA: "Our friend group of six keeps losing track of who chose dinner.
 * Record who picked last and show whose turn it is next." Fairness is driven by
 * recency: whoever has gone the longest without picking (or has never picked) is
 * up next. This keeps the rotation honest even when picks are logged out of
 * order.
 */

export function sortPicksNewestFirst(picks: Pick[]): Pick[] {
  return [...picks].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );
}

/** The most recent pick across the whole group, or null if nobody has picked. */
export function lastPick(picks: Pick[]): Pick | null {
  return sortPicksNewestFirst(picks)[0] ?? null;
}

export function memberById(
  members: Member[],
  memberId: string
): Member | undefined {
  return members.find((member) => member.id === memberId);
}

export function pickCount(picks: Pick[], memberId: string): number {
  return picks.filter((pick) => pick.memberId === memberId).length;
}

/** The ISO timestamp of a member's most recent pick, or null if never. */
export function lastPickedAt(picks: Pick[], memberId: string): string | null {
  return (
    sortPicksNewestFirst(picks).find((pick) => pick.memberId === memberId)
      ?.createdAt ?? null
  );
}

/**
 * The full upcoming order, fairest-first. Members who have never picked come
 * first (preserving the configured group order), followed by everyone else from
 * least-recently to most-recently picked. Ties fall back to group order so the
 * result is always deterministic.
 */
export function rotation(members: Member[], picks: Pick[]): RotationEntry[] {
  return members
    .map((member, index) => ({
      member,
      index,
      pickCount: pickCount(picks, member.id),
      lastPickedAt: lastPickedAt(picks, member.id),
    }))
    .sort((a, b) => {
      const aTime = a.lastPickedAt ? Date.parse(a.lastPickedAt) : -Infinity;
      const bTime = b.lastPickedAt ? Date.parse(b.lastPickedAt) : -Infinity;
      if (aTime !== bTime) return aTime - bTime;
      return a.index - b.index;
    })
    .map(({ member, pickCount, lastPickedAt }) => ({
      member,
      pickCount,
      lastPickedAt,
    }));
}

/** Whoever should pick dinner next. */
export function nextPicker(members: Member[], picks: Pick[]): Member | null {
  return rotation(members, picks)[0]?.member ?? null;
}

/** How many full rounds the group has completed (everyone picked N times). */
export function completedRounds(members: Member[], picks: Pick[]): number {
  if (members.length === 0) return 0;
  const counts = members.map((member) => pickCount(picks, member.id));
  return Math.min(...counts);
}

export interface RecordPickInput {
  memberId: string;
  place: string;
  note?: string;
  /** Defaults to now; injectable for deterministic tests. */
  createdAt?: string;
  /** Defaults to a random id; injectable for deterministic tests. */
  id?: string;
}

/**
 * Returns a new state with the pick appended. Pure: never mutates the input.
 * Throws if the member is unknown or the place is blank so callers surface a
 * clear error instead of writing junk records.
 */
export function recordPick(state: AppState, input: RecordPickInput): AppState {
  if (!memberById(state.members, input.memberId)) {
    throw new Error(`Unknown member: ${input.memberId}`);
  }
  const place = input.place.trim();
  if (!place) {
    throw new Error("A pick needs a place.");
  }
  const pick: Pick = {
    id: input.id ?? `pick-${Date.now()}-${Math.round(Math.random() * 1e6)}`,
    memberId: input.memberId,
    place,
    note: input.note?.trim() || undefined,
    createdAt: input.createdAt ?? new Date().toISOString(),
  };
  return { ...state, picks: [...state.picks, pick] };
}

/** Compact, human-friendly relative time (pure given `now`). */
export function relativeTime(iso: string, now: number = Date.now()): string {
  const diffMs = now - Date.parse(iso);
  if (Number.isNaN(diffMs)) return "";
  const minutes = Math.round(diffMs / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.round(days / 7);
  return `${weeks}w ago`;
}
