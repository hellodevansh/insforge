import { appSpec } from "./appSpec";
import type { Member, Pick } from "./types";

export const seedMembers: Member[] = appSpec.seedData.members.map((row) => ({
  id: row.id,
  name: row.name,
  emoji: row.emoji,
  order: row.order
}));

export const seedPicks: Pick[] = appSpec.seedData.picks.map((row) => ({
  id: row.id,
  picker: row.picker,
  meal: row.meal,
  note: row.note,
  at: row.at
}));

export const pickerOptions: string[] = seedMembers.map((member) => member.name);
