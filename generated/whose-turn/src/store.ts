import { useState, useCallback } from "react";
import type { Diner } from "./types";

const SEED_DINERS: Diner[] = [
  { id: "alex", name: "Alex", picks: 3, lastPick: "Sushi Palace" },
  { id: "jordan", name: "Jordan", picks: 2, lastPick: "Taco Joint" },
  { id: "sam", name: "Sam", picks: 4, lastPick: "Pizza Corner" },
  { id: "riley", name: "Riley", picks: 2, lastPick: "Thai Garden" },
  { id: "casey", name: "Casey", picks: 3, lastPick: "Burger Barn" },
  { id: "morgan", name: "Morgan", picks: 1, lastPick: "Pasta House" },
];

export function nextPicker(diners: Diner[]): Diner | undefined {
  if (diners.length === 0) return undefined;
  return diners.reduce((min, d) => (d.picks < min.picks ? d : min), diners[0]);
}

export function useDinerStore() {
  const [diners, setDiners] = useState<Diner[]>(SEED_DINERS);

  const addDiner = useCallback((name: string) => {
    setDiners((prev) => [
      ...prev,
      { id: crypto.randomUUID(), name, picks: 0, lastPick: "" },
    ]);
  }, []);

  const recordPick = useCallback((id: string, restaurant: string) => {
    setDiners((prev) =>
      prev.map((d) =>
        d.id === id ? { ...d, picks: d.picks + 1, lastPick: restaurant } : d
      )
    );
  }, []);

  const removeDiner = useCallback((id: string) => {
    setDiners((prev) => prev.filter((d) => d.id !== id));
  }, []);

  return { diners, addDiner, recordPick, removeDiner, nextPicker: nextPicker(diners) };
}
