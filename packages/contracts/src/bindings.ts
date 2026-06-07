export type BindingRecord = {
  id: string;
  collection: string;
  data: Record<string, unknown>;
};

const BINDING_PATTERN = /\{\{collections\.([^.}]+)\.(count|0|first|latest)\.?(.*?)\}\}/g;
const ANY_BINDING = /\{\{[^}]+\}\}/;
const VALID_COUNT_BINDING = /^\{\{collections\.([a-zA-Z0-9_-]+)\.count\}\}$/;

/** Resolve {{collections.id.count}} and {{collections.id.first.field}} in UI copy. */
export function resolveBindings(text: string, records: BindingRecord[]): string {
  let output = text.replace(BINDING_PATTERN, (_, collection, mode, field) => {
    const items = records.filter((record) => record.collection === collection);
    if (mode === "count") return String(items.length);
    if (!items.length) return "";
    const record = mode === "latest" ? items[items.length - 1] : items[0];
    if (!field) return "";
    const value = record?.data?.[field];
    return value !== undefined && value !== null ? String(value) : "";
  });

  output = output.replace(ANY_BINDING, "");
  return output.replace(/\s{2,}/g, " ").replace(/\s+([,.!?])/g, "$1").trim();
}

export function resolveBindingValue(value: unknown, records: BindingRecord[], emptyFallback?: string): unknown {
  if (typeof value !== "string") return value;
  if (!value.includes("{{")) return value;
  const resolved = resolveBindings(value, records);
  if (!resolved || looksBroken(resolved)) return emptyFallback ?? "Nothing here yet.";
  return resolved;
}

function looksBroken(text: string) {
  return text.length < 2
    || /\bfor\s*\.?\s*$/i.test(text)
    || /\bby\s*!?\s*$/i.test(text)
    || /\{\{/.test(text);
}

export function hasAnyBinding(text: string | undefined): boolean {
  return Boolean(text && ANY_BINDING.test(text));
}

/** Copy fields (body, title, emptyText) must never contain template syntax. */
export function hasUnsupportedCopyBinding(text: string | undefined): boolean {
  return hasAnyBinding(text);
}

/** Stat values may only be a number or {{collections.id.count}}. */
export function isValidStatBinding(value: unknown): boolean {
  if (typeof value === "number" || typeof value === "boolean") return true;
  if (typeof value !== "string") return false;
  return VALID_COUNT_BINDING.test(value.trim());
}

/** Generation + repair: field-index bindings are not supported in preview. */
export function hasInvalidBindings(text: string | undefined): boolean {
  if (!text) return false;
  return /\{\{collections\.[^}]+\.(0|first|latest|\d+)\./.test(text)
    || /\{\{collections\.[^}]+\.[^}]*\.[^}]*\}\}/.test(text);
}

export function sanitizeSpecCopy(text: string | undefined, emptyText = "Nothing here yet."): string | undefined {
  if (!text || !text.includes("{{")) return text;
  if (hasInvalidBindings(text) || hasAnyBinding(text)) {
    return emptyText;
  }
  return text;
}

export function sanitizeCopyField(text: string | undefined, fallback: string): string {
  if (!text) return fallback;
  if (hasAnyBinding(text)) return fallback;
  return text;
}
