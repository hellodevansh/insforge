import type { AppComponent, AppSpec } from "@summon/contracts";

export type TransformIntent = {
  addFields: Array<{ id: string; label: string; type: "text" | "number" | "boolean" | "select" }>;
  addTab?: { label: string; screenId: string };
  bolderHero: boolean;
  addHistoryTab: boolean;
  renameApp?: string;
  raw: string;
};

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 32) || "field";
}

/** Parse common transform phrases into deterministic edits. */
export function parseTransformIntent(changeRequest: string): TransformIntent {
  const raw = changeRequest.trim();
  const lower = raw.toLowerCase();
  const intent: TransformIntent = {
    addFields: [],
    bolderHero: /\b(bolder|bigger|louder|stronger)\b.*\b(hero|headline|title)\b/i.test(raw)
      || /\b(hero|headline).*\b(bolder|bigger)\b/i.test(raw),
    addHistoryTab: /\b(history|past|log)\b.*\b(tab|screen)\b/i.test(raw)
      || /\b(add|new)\b.*\bhistory\b/i.test(raw),
    raw
  };

  for (const match of raw.matchAll(/\badd(?:\s+a)?\s+([a-z][a-z0-9\s-]{1,40}?)\s+field\b/gi)) {
    const label = match[1].trim();
    const id = slugify(label);
    const type = /rating|score|amount|price|count|number|hours|buy/i.test(label)
      ? "number" as const
      : /done|paid|complete|taken|active|overdue/i.test(label)
        ? "boolean" as const
        : "text" as const;
    intent.addFields.push({ id, label, type });
  }

  if (!intent.addFields.length && /\b(note|notes|comment|comments|reminder|location|restaurant)\b/i.test(lower)) {
    const word = lower.match(/\b(note|notes|comment|comments|reminder|location|restaurant)\b/i)?.[1] ?? "note";
    intent.addFields.push({
      id: slugify(word),
      label: word.charAt(0).toUpperCase() + word.slice(1),
      type: "text"
    });
  }

  const rename = raw.match(/\b(?:rename(?:\s+to)?|call\s+it)\s+["']?([^"'\n]+?)["']?(?:\s*$|\.)/i);
  if (rename?.[1]) intent.renameApp = rename[1].trim().slice(0, 40);

  if (intent.addHistoryTab) {
    intent.addTab = { label: "History", screenId: "history" };
  }

  return intent;
}

export function fullSpecForRefine(spec: AppSpec) {
  return {
    metadata: spec.metadata,
    theme: spec.theme,
    collections: spec.collections,
    navigation: spec.navigation,
    screens: spec.screens.map((screen) => ({
      id: screen.id,
      title: screen.title,
      components: screen.components.map((component) => ({
        ...component,
        body: component.body?.slice(0, 280),
        emptyText: component.emptyText?.slice(0, 140)
      }))
    })),
    actions: spec.actions,
    seedData: spec.seedData
  };
}

function findPrimaryCollection(spec: AppSpec) {
  const form = spec.screens.flatMap((screen) => screen.components).find((component) => component.type === "form");
  if (form?.collection) return spec.collections.find((collection) => collection.id === form.collection);
  return spec.collections[0];
}

function findPrimaryForm(spec: AppSpec) {
  return spec.screens.flatMap((screen) => screen.components).find((component) => component.type === "form");
}

/** Apply rule-based transforms before/after AI — guarantees common requests land. */
export function applyDeterministicTransform(spec: AppSpec, intent: TransformIntent): AppSpec {
  const next: AppSpec = structuredClone(spec);
  const collection = findPrimaryCollection(next);
  const form = findPrimaryForm(next);

  for (const field of intent.addFields) {
    if (!collection) break;
    if (collection.fields.some((existing) => existing.id === field.id)) continue;
    collection.fields.push({
      id: field.id,
      label: field.label,
      type: field.type,
      placeholder: field.label,
      required: false
    });
    if (form && form.collection === collection.id) {
      form.fields = [...(form.fields ?? []), field.id].slice(0, 8);
    }
  }

  if (intent.bolderHero) {
    for (const screen of next.screens) {
      for (const component of screen.components) {
        if (component.type !== "hero" || !component.title) continue;
        if (!component.title.endsWith("!")) component.title = `${component.title}!`;
        if (component.body && component.body.length < 120) {
          component.body = `${component.body} Tap below to jump in.`;
        }
      }
    }
  }

  if (intent.addTab && !next.screens.some((screen) => screen.id === intent.addTab!.screenId)) {
    if (next.screens.length < 4) {
      const listCollection = collection?.id ?? next.collections[0]?.id;
      next.screens.push({
        id: intent.addTab.screenId,
        title: intent.addTab.label,
        components: listCollection
          ? [{
            id: `${intent.addTab.screenId}_list`,
            type: "recordList",
            collection: listCollection,
            title: "Past entries",
            emptyText: "Nothing here yet."
          }]
          : [{
            id: `${intent.addTab.screenId}_text`,
            type: "text",
            title: intent.addTab.label,
            body: "History will show up here."
          }]
      });
      next.navigation.tabs = [
        ...(next.navigation.tabs ?? []),
        { screenId: intent.addTab.screenId, label: intent.addTab.label, icon: "📜" }
      ].slice(0, 4);
    }
  }

  if (intent.renameApp) {
    next.metadata.name = intent.renameApp.slice(0, 40);
  }

  return next;
}

function mergeFields(
  prior: AppSpec["collections"][number],
  generated?: AppSpec["collections"][number]
) {
  const fields = [...prior.fields];
  for (const field of generated?.fields ?? []) {
    if (!fields.some((existing) => existing.id === field.id)) fields.push(field);
  }
  return { ...prior, label: generated?.label ?? prior.label, fields: fields.slice(0, 8) };
}

function mergeComponent(prior: AppComponent, generated: AppComponent): AppComponent {
  return { ...prior, ...generated, id: prior.id };
}

function mergeScreen(
  prior: AppSpec["screens"][number],
  generated?: AppSpec["screens"][number]
) {
  if (!generated) return prior;
  const components = [...prior.components];
  for (const component of generated.components) {
    const index = components.findIndex((existing) => existing.id === component.id);
    if (index >= 0) components[index] = mergeComponent(components[index], component);
    else if (components.length < 12) components.push(component);
  }
  return {
    ...prior,
    title: generated.title || prior.title,
    components
  };
}

/** Keep the working app; overlay AI output without full rebuild. */
export function mergeRefinedSpec(prior: AppSpec, generated: AppSpec, changeRequest: string): AppSpec {
  const lower = changeRequest.toLowerCase();
  const keepTheme = !/\b(color|theme|palette|dark|light|mode)\b/i.test(lower);

  const generatedByCollection = new Map(generated.collections.map((collection) => [collection.id, collection]));
  const generatedByScreen = new Map(generated.screens.map((screen) => [screen.id, screen]));

  const collections = prior.collections.map((collection) =>
    mergeFields(collection, generatedByCollection.get(collection.id))
  );
  for (const collection of generated.collections) {
    if (!collections.some((existing) => existing.id === collection.id) && collections.length < 4) {
      collections.push(collection);
    }
  }

  const screens = prior.screens.map((screen) =>
    mergeScreen(screen, generatedByScreen.get(screen.id))
  );
  for (const screen of generated.screens) {
    if (!screens.some((existing) => existing.id === screen.id) && screens.length < 4) {
      screens.push(screen);
    }
  }

  const actionIds = new Set(prior.actions.map((action) => action.id));
  const actions = [...prior.actions];
  for (const action of generated.actions) {
    if (!actionIds.has(action.id) && actions.length < 16) {
      actions.push(action);
      actionIds.add(action.id);
    }
  }

  const navChange = /\b(tab|screen|nav|history|home)\b/i.test(lower);

  const merged: AppSpec = {
    ...prior,
    metadata: {
      ...prior.metadata,
      name: generated.metadata.name.length <= 40 && lower.includes("rename")
        ? generated.metadata.name
        : prior.metadata.name,
      tagline: generated.metadata.tagline || prior.metadata.tagline,
      emojiIcon: prior.metadata.emojiIcon
    },
    theme: keepTheme ? prior.theme : generated.theme,
    collections,
    screens,
    actions,
    navigation: navChange && generated.navigation.tabs?.length
      ? generated.navigation
      : prior.navigation,
    seedData: prior.seedData
  };

  return applyDeterministicTransform(merged, parseTransformIntent(changeRequest));
}

export function transformWasApplied(prior: AppSpec, next: AppSpec, intent: TransformIntent): string | null {
  if (intent.addFields.length) {
    const collection = findPrimaryCollection(next);
    for (const field of intent.addFields) {
      if (!collection?.fields.some((existing) => existing.id === field.id)) {
        return `missing field ${field.id}`;
      }
    }
  }
  if (intent.addHistoryTab && !next.screens.some((screen) => screen.id === "history")) {
    return "missing history screen";
  }
  if (intent.bolderHero) {
    const priorHero = prior.screens.flatMap((screen) => screen.components).find((component) => component.type === "hero");
    const nextHero = next.screens.flatMap((screen) => screen.components).find((component) => component.type === "hero");
    if (priorHero && nextHero && priorHero.title === nextHero.title && priorHero.body === nextHero.body) {
      return "hero not updated";
    }
  }
  return null;
}

export function formatRefineDesignLock(spec: AppSpec) {
  return `
## KEEP existing visual identity (do not re-theme unless the user asked)
- App name: ${spec.metadata.name}
- Theme mode: ${spec.theme.mode}, radius: ${spec.theme.radius}
- Colors: primary ${spec.theme.primary}, accent ${spec.theme.accent}, background ${spec.theme.background}
- Keep screen ids: ${spec.screens.map((screen) => screen.id).join(", ")}
- Keep collection ids: ${spec.collections.map((collection) => collection.id).join(", ")}
`.trim();
}
