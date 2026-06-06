import { useCallback, useMemo, useState } from "react";
import { seedMembers, seedPicks } from "./data";
import { rotation } from "./rotation";
import type { Member, Pick } from "./types";

let counter = 1000;
function nextId(prefix: string): string {
  counter += 1;
  return `${prefix}-${counter}`;
}

export type NewPick = { picker: string; meal: string; note?: string };

export function useDinnerStore() {
  const [members, setMembers] = useState<Member[]>(seedMembers);
  const [picks, setPicks] = useState<Pick[]>(seedPicks);

  const addPick = useCallback((input: NewPick) => {
    setPicks((current) => {
      const at = current.reduce((max, pick) => Math.max(max, pick.at), 0) + 1;
      const pick: Pick = {
        id: nextId("pick"),
        picker: input.picker,
        meal: input.meal.trim(),
        note: input.note?.trim() ? input.note.trim() : undefined,
        at
      };
      return [...current, pick];
    });
  }, []);

  const undoPick = useCallback((id: string) => {
    setPicks((current) => current.filter((pick) => pick.id !== id));
  }, []);

  const addMember = useCallback((name: string, emoji: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setMembers((current) => [
      ...current,
      {
        id: nextId("member"),
        name: trimmed,
        emoji: emoji.trim() || "🙂",
        order: current.reduce((max, member) => Math.max(max, member.order), 0) + 1
      }
    ]);
  }, []);

  const view = useMemo(() => rotation(members, picks), [members, picks]);

  return { members, picks, view, addPick, undoPick, addMember };
}

export type DinnerStore = ReturnType<typeof useDinnerStore>;
