import type { AppSpec } from "@summon/contracts";

export type AppRecord = {
  id: string;
  collection: string;
  data: Record<string, unknown>;
};

let counter = 0;
function nextId(prefix: string) {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter}`;
}

/** Build the initial record set from the AppSpec seed data. */
export function seedRecords(spec: AppSpec): AppRecord[] {
  return Object.entries(spec.seedData).flatMap(([collection, rows]) =>
    rows.map((data) => ({
      id: String(data.id ?? nextId(collection)),
      collection,
      data: { ...data }
    }))
  );
}

/** Append a new record to a collection (mirrors the createRecord action). */
export function createRecord(
  records: AppRecord[],
  collection: string,
  data: Record<string, unknown>
): AppRecord[] {
  return [
    ...records,
    {
      id: nextId(collection),
      collection,
      data: { ...data }
    }
  ];
}

/** Flip a boolean field on a single record (mirrors the toggleField action). */
export function toggleField(
  records: AppRecord[],
  collection: string,
  recordId: string,
  field: string
): AppRecord[] {
  return records.map((record) =>
    record.id === recordId && record.collection === collection
      ? { ...record, data: { ...record.data, [field]: !record.data[field] } }
      : record
  );
}

/** Count records in a collection. */
export function countRecords(records: AppRecord[], collection: string): number {
  return records.filter((record) => record.collection === collection).length;
}

/** Resolve {{collections.<id>.count}} bindings used by stat components. */
export function resolveBinding(value: unknown, records: AppRecord[]): string {
  if (typeof value !== "string") return String(value ?? "");
  return value.replace(/\{\{collections\.([^.]+)\.count\}\}/g, (_match, collection: string) =>
    String(countRecords(records, collection))
  );
}

export type DinnerTurn = {
  /** Who picked dinner most recently (or null when nobody has yet). */
  lastPicker: string | null;
  /** Who is up next based on rotation order. */
  nextPicker: string;
};

/**
 * Product-DNA behaviour: given the rotation of friends and the history of who
 * picked (oldest first), report who picked last and whose turn is next.
 */
export function whoseTurn(group: string[], pickHistory: string[]): DinnerTurn {
  if (group.length === 0) return { lastPicker: null, nextPicker: "" };
  const lastPicker = pickHistory.length ? pickHistory[pickHistory.length - 1] : null;
  if (lastPicker === null) return { lastPicker: null, nextPicker: group[0] };
  const lastIndex = group.indexOf(lastPicker);
  const nextIndex = lastIndex === -1 ? 0 : (lastIndex + 1) % group.length;
  return { lastPicker, nextPicker: group[nextIndex] };
}
