export interface Member {
  id: string;
  name: string;
  emoji: string;
}

export interface Pick {
  id: string;
  memberId: string;
  place: string;
  note?: string;
  /** ISO-8601 timestamp of when the dinner was picked. */
  createdAt: string;
}

export interface AppState {
  members: Member[];
  picks: Pick[];
}

/** A member annotated with the rotation facts the UI needs. */
export interface RotationEntry {
  member: Member;
  pickCount: number;
  /** ISO timestamp of this member's most recent pick, or null if never. */
  lastPickedAt: string | null;
}
