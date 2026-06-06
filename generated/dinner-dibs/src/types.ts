export type Member = {
  id: string;
  name: string;
  emoji: string;
  order: number;
};

export type Pick = {
  id: string;
  picker: string;
  meal: string;
  note?: string;
  /** Monotonic sequence number; higher means more recent. */
  at: number;
};

export type RotationView = {
  /** The member whose turn it is to pick dinner next. */
  next: Member | null;
  /** The most recent pick, or null if nobody has picked yet. */
  last: Pick | null;
  /** Members ordered by how overdue they are (next pickers first). */
  upcoming: Member[];
  /** How many times each member has picked, keyed by member name. */
  countsByName: Record<string, number>;
};
