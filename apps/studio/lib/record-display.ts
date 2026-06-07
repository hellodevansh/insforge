import type { AppSpec } from "@summon/contracts";
import type { AppRecord } from "@/lib/types";

export function recordHeadline(spec: AppSpec, collectionId: string | undefined, data: Record<string, unknown>) {
  if (!collectionId) return String(data.title ?? data.name ?? data.plant ?? Object.values(data)[0] ?? "Entry");
  const collection = spec.collections.find((item) => item.id === collectionId);
  const primary = collection?.fields[0]?.id;
  return String(primary ? data[primary] : data.title ?? data.name ?? "Entry");
}

export function recordSubtitle(spec: AppSpec, collectionId: string | undefined, data: Record<string, unknown>) {
  if (!collectionId) return String(data.note ?? data.body ?? "");
  const collection = spec.collections.find((item) => item.id === collectionId);
  const secondary = collection?.fields[1]?.id;
  return String(secondary ? data[secondary] : data.note ?? data.body ?? "");
}

export function recordMetric(spec: AppSpec, collectionId: string | undefined, data: Record<string, unknown>) {
  const collection = spec.collections.find((item) => item.id === collectionId);
  const numeric = collection?.fields.find((field) => field.type === "number");
  if (numeric && data[numeric.id] !== undefined) return String(data[numeric.id]);
  if (typeof data.score === "number") return String(data.score);
  if (typeof data.severity === "number") return String(data.severity);
  return "";
}

export function chartHeights(records: AppRecord[], collectionId: string | undefined) {
  const values = records
    .filter((record) => record.collection === collectionId)
    .map((record) => {
      const n = Object.values(record.data).find((value) => typeof value === "number");
      return typeof n === "number" ? n : 1;
    });
  if (!values.length) return [24, 40, 32, 56, 28];
  const max = Math.max(...values, 1);
  return values.slice(0, 5).map((value) => Math.round(24 + (value / max) * 64));
}
