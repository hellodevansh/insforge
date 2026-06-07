import type { AppAction, AppSpec } from "./index";

export type AppRecord = {
  id: string;
  collection: string;
  data: Record<string, unknown>;
};

/** Resolve screen id — never return a missing screen. */
export function resolveScreenId(spec: AppSpec, screenId?: string): string {
  const ids = new Set(spec.screens.map((screen) => screen.id));
  if (screenId && ids.has(screenId)) return screenId;
  if (ids.has(spec.navigation.initialScreenId)) return spec.navigation.initialScreenId;
  return spec.screens[0]?.id ?? spec.navigation.initialScreenId;
}

export function resolveScreen(spec: AppSpec, screenId?: string) {
  const id = resolveScreenId(spec, screenId);
  return spec.screens.find((screen) => screen.id === id) ?? spec.screens[0];
}

/** Action to run when user taps a record row. */
export function resolveRecordTapAction(spec: AppSpec, collectionId?: string): AppAction | undefined {
  if (!collectionId) return undefined;
  const direct = spec.actions.find(
    (action) => action.type === "toggleField" && action.collection === collectionId
  );
  if (direct) return direct;

  const collection = spec.collections.find((item) => item.id === collectionId);
  const boolField = collection?.fields.find((field) => field.type === "boolean");
  if (!boolField) return undefined;

  return {
    id: `toggle_${collectionId}_${boolField.id}`,
    type: "toggleField",
    collection: collectionId,
    field: boolField.id,
    label: "Toggle"
  };
}

export function sanitizeRecordPayload(
  collection: { fields: Array<{ id: string; type: string; required?: boolean }> } | undefined,
  payload: Record<string, unknown>,
  fieldIds?: string[]
): Record<string, unknown> {
  if (!collection) return { ...payload };

  const allowed = new Set(
    fieldIds?.length
      ? fieldIds
      : collection.fields.map((field) => field.id)
  );

  const data: Record<string, unknown> = {};
  for (const field of collection.fields) {
    if (!allowed.has(field.id)) continue;
    const raw = payload[field.id];
    if (field.type === "number") {
      const n = typeof raw === "number" ? raw : Number(raw);
      data[field.id] = Number.isFinite(n) ? n : 0;
    } else if (field.type === "boolean") {
      data[field.id] = Boolean(raw);
    } else {
      const text = raw === undefined || raw === null ? "" : String(raw).trim();
      data[field.id] = text || (field.required ? field.id : "");
    }
  }
  return data;
}

export function applyRecordAction(
  records: AppRecord[],
  action: AppAction,
  payload: Record<string, unknown>,
  spec?: AppSpec
): AppRecord[] {
  const next = records.map((record) => ({
    ...record,
    data: { ...record.data }
  }));

  if (action.type === "createRecord") {
    const collectionId = action.collection;
    if (!collectionId) return next;
    const collection = spec?.collections.find((item) => item.id === collectionId);
    const fieldIds = collection?.fields.map((field) => field.id);
    next.push({
      id: crypto.randomUUID(),
      collection: collectionId,
      data: sanitizeRecordPayload(collection, payload, fieldIds)
    });
    return next;
  }

  if (!action.collection) return next;

  const recordId = String(payload.recordId ?? "");
  const record = next.find(
    (item) => item.id === recordId && item.collection === action.collection
  );
  if (!record) return next;

  if (action.type === "deleteRecord") {
    return next.filter((item) => item.id !== record.id);
  }

  if (action.type === "updateRecord") {
    const collection = spec?.collections.find((item) => item.id === action.collection);
    const { recordId: _ignored, ...rest } = payload;
    record.data = {
      ...record.data,
      ...sanitizeRecordPayload(collection, rest as Record<string, unknown>)
    };
    return next;
  }

  if (action.type === "toggleField") {
    let field = action.field;
    if (!field && spec) {
      field = spec.collections
        .find((item) => item.id === action.collection)
        ?.fields.find((item) => item.type === "boolean")?.id;
    }
    if (!field) return next;
    record.data[field] = !record.data[field];
    return next;
  }

  if (action.type === "incrementField") {
    const field = action.field;
    if (!field) return next;
    record.data[field] = Number(record.data[field] ?? 0) + Number(action.value ?? 1);
    return next;
  }

  return next;
}

export function isClientSideAction(action: AppAction): boolean {
  return action.type === "navigate" || action.type === "back";
}
