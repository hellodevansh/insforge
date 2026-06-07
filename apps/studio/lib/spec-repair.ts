import { appSpecSchema, type AppSpec } from "@summon/contracts";
import {
  hasAnyBinding,
  isValidStatBinding,
  sanitizeCopyField,
  sanitizeSpecCopy
} from "@summon/contracts";

const LIMITS = {
  screens: 4,
  collections: 4,
  tabs: 4,
  componentsPerScreen: 12,
  fieldsPerCollection: 8,
  fieldsPerForm: 8,
  actions: 16,
  demoSteps: 6,
  totalComponents: 30,
  seedRecordsPerCollection: 8
} as const;

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function trimArray<T>(items: T[] | undefined, max: number): T[] | undefined {
  if (!items) return items;
  return items.length > max ? items.slice(0, max) : items;
}

/** Shrink raw AI JSON to fit Zod limits before validation. */
export function coerceAppSpecRaw(raw: unknown): unknown {
  if (!isObject(raw)) return raw;

  const spec: Record<string, unknown> = { ...raw };

  if (Array.isArray(spec.collections)) {
    spec.collections = trimArray(
      spec.collections.map((collection) => {
        if (!isObject(collection)) return collection;
        return {
          ...collection,
          fields: trimArray(
            Array.isArray(collection.fields) ? collection.fields : [],
            LIMITS.fieldsPerCollection
          )
        };
      }),
      LIMITS.collections
    );
  }

  if (Array.isArray(spec.screens)) {
    let screens = spec.screens.map((screen) => {
      if (!isObject(screen)) return screen;
      const components = Array.isArray(screen.components) ? screen.components : [];
      return {
        ...screen,
        components: trimArray(
          components.map((component) => {
            if (!isObject(component)) return component;
            if (!Array.isArray(component.fields)) return component;
            return { ...component, fields: trimArray(component.fields, LIMITS.fieldsPerForm) };
          }),
          LIMITS.componentsPerScreen
        )
      };
    });

    if (screens.length > LIMITS.screens) {
      const nav = isObject(spec.navigation) ? spec.navigation : undefined;
      const initial = typeof nav?.initialScreenId === "string" ? nav.initialScreenId : undefined;
      const prioritized = [
        ...screens.filter((screen) => isObject(screen) && screen.id === initial),
        ...screens.filter((screen) => isObject(screen) && screen.id !== initial && hasComponentType(screen, "form")),
        ...screens.filter((screen) => isObject(screen) && screen.id !== initial && !hasComponentType(screen, "form"))
      ];
      const seen = new Set<string>();
      screens = prioritized.filter((screen) => {
        if (!isObject(screen) || typeof screen.id !== "string") return true;
        if (seen.has(screen.id)) return false;
        seen.add(screen.id);
        return true;
      }).slice(0, LIMITS.screens);
    }

    spec.screens = screens;
  }

  if (Array.isArray(spec.actions)) {
    spec.actions = trimArray(spec.actions, LIMITS.actions);
  }

  if (Array.isArray(spec.demoSteps)) {
    spec.demoSteps = trimArray(spec.demoSteps, LIMITS.demoSteps);
  }

  if (isObject(spec.navigation)) {
    const screenIds = new Set(
      (Array.isArray(spec.screens) ? spec.screens : [])
        .filter(isObject)
        .map((screen) => screen.id)
        .filter((id): id is string => typeof id === "string")
    );
    const navigation: Record<string, unknown> = { ...spec.navigation };
    if (typeof navigation.initialScreenId === "string" && !screenIds.has(navigation.initialScreenId)) {
      navigation.initialScreenId = [...screenIds][0] ?? navigation.initialScreenId;
    }
    if (Array.isArray(navigation.tabs)) {
      navigation.tabs = trimArray(
        navigation.tabs.filter(
          (tab) => isObject(tab) && typeof tab.screenId === "string" && screenIds.has(tab.screenId)
        ),
        LIMITS.tabs
      );
    }
    spec.navigation = navigation;
  }

  if (isObject(spec.seedData)) {
    const seedData: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(spec.seedData)) {
      seedData[key] = Array.isArray(value) ? trimArray(value, LIMITS.seedRecordsPerCollection) : value;
    }
    spec.seedData = seedData;
  }

  return trimTotalComponents(spec);
}

function hasComponentType(screen: Record<string, unknown>, type: string) {
  return Array.isArray(screen.components)
    && screen.components.some((component) => isObject(component) && component.type === type);
}

function trimTotalComponents(spec: Record<string, unknown>) {
  if (!Array.isArray(spec.screens)) return spec;
  let remaining = LIMITS.totalComponents;
  const screens = spec.screens.map((screen) => {
    if (!isObject(screen) || !Array.isArray(screen.components)) return screen;
    if (remaining <= 0) return { ...screen, components: [] };
    const components = screen.components.slice(0, Math.min(screen.components.length, remaining, LIMITS.componentsPerScreen));
    remaining -= components.length;
    return { ...screen, components };
  }).filter((screen) => isObject(screen) && Array.isArray(screen.components) && screen.components.length > 0);

  return { ...spec, screens: screens.length ? screens : spec.screens };
}

function defaultCountBinding(spec: AppSpec, collectionId?: string) {
  const collection = collectionId ?? spec.collections[0]?.id ?? "items";
  return `{{collections.${collection}.count}}`;
}

function sanitizeComponentCopy(
  component: AppSpec["screens"][number]["components"][number],
  spec: AppSpec
) {
  if (component.type === "form" && component.collection) {
    const collection = spec.collections.find((item) => item.id === component.collection);
    if (!collection) return component;
    const validFields = (component.fields ?? []).filter((fieldId) =>
      collection.fields.some((field) => field.id === fieldId)
    );
    if (validFields.length) return { ...component, fields: validFields };
    return { ...component, fields: collection.fields.slice(0, 4).map((field) => field.id) };
  }

  const copy = { ...component };
  const emptyFallback = copy.emptyText ?? "Nothing here yet.";

  if (typeof copy.body === "string" && hasAnyBinding(copy.body)) {
    copy.body = sanitizeCopyField(
      copy.body,
      component.type === "aiResult"
        ? emptyFallback
        : sanitizeSpecCopy(copy.body, emptyFallback) ?? emptyFallback
    );
  }
  if (typeof copy.title === "string" && hasAnyBinding(copy.title)) {
    copy.title = sanitizeCopyField(copy.title, copy.title?.replace(ANY_BINDING_IN_STRING, "").trim() || "Overview");
  }
  if (typeof copy.emptyText === "string" && hasAnyBinding(copy.emptyText)) {
    copy.emptyText = sanitizeCopyField(copy.emptyText, "Add your first entry to get started.");
  }
  if (component.type === "stat" && !isValidStatBinding(copy.value)) {
    copy.value = defaultCountBinding(spec, copy.collection);
  }

  return copy;
}

const ANY_BINDING_IN_STRING = /\{\{[^}]+\}\}/g;

function collectionIsWired(spec: AppSpec, collectionId: string) {
  return spec.screens.some((screen) =>
    screen.components.some(
      (component) =>
        ((component.type === "recordList" || component.type === "timeline") && component.collection === collectionId)
        || (component.type === "form" && component.collection === collectionId)
    )
  );
}

/** Ensure every collection is visible via a list or form — fixes incomplete AI output for any domain. */
function ensureCollectionsWired(spec: AppSpec): AppSpec {
  let screens = spec.screens.map((screen) => ({
    ...screen,
    components: [...screen.components]
  }));

  const totalComponents = () => screens.reduce((count, screen) => count + screen.components.length, 0);

  for (const collection of spec.collections) {
    if (collectionIsWired({ ...spec, screens }, collection.id)) continue;
    if (totalComponents() >= LIMITS.totalComponents) break;

    const targetIndex = screens.findIndex((screen) => screen.id === spec.navigation.initialScreenId);
    if (targetIndex < 0 || screens[targetIndex].components.length >= LIMITS.componentsPerScreen) continue;

    const target = screens[targetIndex];
    screens[targetIndex] = {
      ...target,
      components: [
        ...target.components,
        {
          id: safeId("list", collection.id),
          type: "recordList",
          collection: collection.id,
          title: collection.label,
          emptyText: `No ${collection.label.toLowerCase()} yet — add your first.`
        }
      ]
    };
  }

  return { ...spec, screens };
}

function safeId(prefix: string, ...parts: string[]) {
  const raw = `${prefix}_${parts.filter(Boolean).join("_")}`.replace(/[^a-zA-Z0-9_-]/g, "");
  return (raw || prefix).slice(0, 40);
}

/** Wire forms, toggles, and buttons so every tap does something valid. */
function ensureActionGraph(spec: AppSpec): AppSpec {
  const screenIds = new Set(spec.screens.map((screen) => screen.id));
  let actions = [...spec.actions];
  const actionIds = () => new Set(actions.map((action) => action.id));

  const screens = spec.screens.map((screen) => ({
    ...screen,
    components: screen.components.map((component) => ({ ...component }))
  }));

  for (const collection of spec.collections) {
    const boolField = collection.fields.find((field) => field.type === "boolean");
    if (!boolField) continue;
    const toggleId = safeId("toggle", collection.id, boolField.id);
    if (!actionIds().has(toggleId)) {
      actions.push({
        id: toggleId,
        type: "toggleField",
        collection: collection.id,
        field: boolField.id,
        label: "Mark done"
      });
    }
  }

  for (const screen of screens) {
    for (const component of screen.components) {
      if (component.type === "form" && component.collection) {
        const collection = spec.collections.find((item) => item.id === component.collection);
        let action = component.actionId ? actions.find((item) => item.id === component.actionId) : undefined;
        const createId = safeId("create", component.collection);
        if (!action || (action.type !== "createRecord" && action.type !== "updateRecord")) {
          if (!actionIds().has(createId)) {
            actions.push({
              id: createId,
              type: "createRecord",
              collection: component.collection,
              label: collection ? `Save ${collection.label}` : "Save"
            });
          }
          component.actionId = createId;
        } else if (!action.collection) {
          action.collection = component.collection;
        }
        if (!component.fields?.length && collection) {
          component.fields = collection.fields.slice(0, 6).map((field) => field.id);
        }
      }

      if (component.type === "button" && component.actionId && !actionIds().has(component.actionId)) {
        const formScreen = screens.find((candidate) =>
          candidate.components.some((item) => item.type === "form")
        );
        const navId = safeId("nav", component.id);
        actions.push({
          id: navId,
          type: "navigate",
          target: formScreen?.id ?? spec.navigation.initialScreenId,
          label: component.title ?? "Continue"
        });
        component.actionId = navId;
      }
    }
  }

  actions = actions
    .map((action) => {
      if (action.type === "createRecord" && !action.collection && spec.collections[0]) {
        return { ...action, collection: spec.collections[0].id };
      }
      if (action.type === "toggleField" && !action.field && action.collection) {
        const boolField = spec.collections
          .find((item) => item.id === action.collection)
          ?.fields.find((field) => field.type === "boolean");
        if (boolField) return { ...action, field: boolField.id };
      }
      return action;
    })
    .filter((action) => action.type !== "navigate" || !action.target || screenIds.has(action.target));

  for (const screen of screens) {
    if (screen.components.length === 0) {
      screen.components.push({
        id: `${screen.id}_intro`,
        type: "text",
        title: screen.title,
        body: "Use the tabs or buttons below to continue."
      });
    }
  }

  return { ...spec, actions, screens };
}

/** Orphan screens (not home, not in tabs) must have a back button wired. */
function ensureEscapeRoutes(spec: AppSpec): AppSpec {
  const home = spec.navigation.initialScreenId;
  const tabs = new Set(spec.navigation.tabs?.map((tab) => tab.screenId) ?? []);
  let actions = [...spec.actions];
  const actionIds = () => new Set(actions.map((action) => action.id));

  const screens = spec.screens.map((screen) => ({
    ...screen,
    components: [...screen.components]
  }));

  for (const screen of screens) {
    if (screen.id === home || tabs.has(screen.id)) continue;
    if (screen.components.length >= LIMITS.componentsPerScreen) continue;

    const hasBackButton = screen.components.some((component) => {
      if (component.type !== "button" || !component.actionId) return false;
      const action = actions.find((item) => item.id === component.actionId);
      return action?.type === "back";
    });
    if (hasBackButton) continue;

    const backActionId = safeId("back", screen.id);
    if (!actionIds().has(backActionId)) {
      actions.push({ id: backActionId, type: "back", label: "Back" });
    }

    screen.components.unshift({
      id: safeId("btn", "back", screen.id),
      type: "button",
      title: "← Back",
      actionId: backActionId
    });
  }

  return { ...spec, actions, screens };
}

/** Normalize validated spec so preview runtime never breaks on common mistakes. */
export function repairAppSpec(spec: AppSpec): AppSpec {
  const coerced = coerceAppSpecRaw(spec) as AppSpec;
  const screenIds = new Set(coerced.screens.map((screen) => screen.id));

  let initialScreenId = coerced.navigation.initialScreenId;
  if (!screenIds.has(initialScreenId)) {
    initialScreenId = coerced.screens[0]?.id ?? initialScreenId;
  }

  const actions = coerced.actions.filter((action) => {
    if (action.type === "navigate" && action.target && !screenIds.has(action.target)) return false;
    return true;
  });

  const screens = coerced.screens.map((screen) => ({
    ...screen,
    components: screen.components.map((component) => sanitizeComponentCopy(component, coerced))
  }));

  const tabs = coerced.navigation.tabs?.filter((tab) => screenIds.has(tab.screenId));
  const navigation = tabs?.length
    ? { ...coerced.navigation, initialScreenId, tabs: tabs.slice(0, LIMITS.tabs) }
    : { type: coerced.navigation.type, initialScreenId };

  const isDark = coerced.theme.mode === "dark" || luminance(coerced.theme.background) < 0.35;

  const graph = ensureActionGraph({
    ...coerced,
    collections: coerced.collections.slice(0, LIMITS.collections),
    screens: (screens.length ? screens : coerced.screens).slice(0, LIMITS.screens),
    theme: { ...coerced.theme, mode: isDark ? "dark" as const : "light" as const },
    navigation,
    actions: actions.slice(0, LIMITS.actions)
  });

  const repairedActionIds = new Set(graph.actions.map((action) => action.id));
  const cleanedScreens = graph.screens.map((screen) => ({
    ...screen,
    components: screen.components.filter((component) => {
      if ((component.type === "form" || component.type === "button") && component.actionId) {
        return repairedActionIds.has(component.actionId);
      }
      return true;
    })
  }));

  const wired = ensureCollectionsWired({ ...graph, screens: cleanedScreens });
  const escaped = ensureEscapeRoutes(wired);

  const trimmed = coerceAppSpecRaw(escaped) as AppSpec;
  return appSpecSchema.parse(trimmed);
}

export function parseAndRepairSpec(raw: unknown): AppSpec | undefined {
  const coerced = coerceAppSpecRaw(raw);
  const parsed = appSpecSchema.safeParse(coerced);
  if (!parsed.success) return undefined;
  try {
    return repairAppSpec(parsed.data);
  } catch {
    return undefined;
  }
}

function luminance(hex: string) {
  const raw = hex.replace("#", "");
  if (raw.length !== 6) return 0.5;
  const r = parseInt(raw.slice(0, 2), 16) / 255;
  const g = parseInt(raw.slice(2, 4), 16) / 255;
  const b = parseInt(raw.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function heroForeground(theme: AppSpec["theme"]) {
  return theme.mode === "dark" ? theme.text : "#0a0b0d";
}

export function listScreenForCollection(spec: AppSpec, collectionId: string) {
  return spec.screens.find((screen) =>
    screen.components.some(
      (component) =>
        (component.type === "recordList" || component.type === "timeline")
        && component.collection === collectionId
    )
  )?.id;
}

export function compactSpecForRefine(spec: AppSpec) {
  return {
    metadata: spec.metadata,
    theme: { mode: spec.theme.mode, radius: spec.theme.radius },
    collections: spec.collections.map((collection) => ({
      id: collection.id,
      label: collection.label,
      fields: collection.fields.map((field) => ({ id: field.id, label: field.label, type: field.type }))
    })),
    navigation: spec.navigation,
    screens: spec.screens.map((screen) => ({
      id: screen.id,
      title: screen.title,
      components: screen.components.map((component) => ({
        id: component.id,
        type: component.type,
        collection: component.collection,
        actionId: component.actionId,
        fields: component.fields
      }))
    })),
    actions: spec.actions.map((action) => ({
      id: action.id,
      type: action.type,
      collection: action.collection,
      target: action.target,
      label: action.label
    }))
  };
}
