/**
 * Functional coherence rules — apps must work and make sense before looking flashy.
 */

import {
  hasAnyBinding,
  hasUnsupportedCopyBinding,
  isValidStatBinding,
  type AppSpec
} from "@summon/contracts";
import type { ProductRequirements } from "@summon/contracts";

export const FUNCTIONAL_COHERENCE_RULES = `
## Functional coherence — the app must WORK

Design is secondary to a coherent product that fulfills the locked requirements.

### Product logic (mandatory)
- Every screen maps to ONE step in primaryWorkflow — no filler screens.
- Every collection in keyEntities gets exactly the fields needed for that entity — no generic "items".
- Every form creates/updates records the user actually needs for the core job.
- Every button and form actionId must trigger a defined action that advances the workflow.
- NO decorative buttons, NO random navigate targets, NO showToast/mockIntegration unless listed in mockedCapabilities.
- Stats must show real metrics (collection counts only via {{collections.id.count}}) tied to the core job.
- Lists show the entity the user cares about; emptyText invites the first real action.
- Use recordList/timeline for live data — NEVER put {{...}} in body, title, or emptyText.
- aiResult is for static guidance only ("Add your first chore to start the wheel") — not fake dynamic data.

### Action discipline
- createRecord: used on submit forms for key entities
- navigate/back: only between workflow screens
- toggleField/incrementField: only when requirements imply status toggles or counters
- Do NOT add actions that don't serve mustHaveActions

### Screen composition
- 2–4 screens max, each with a clear single purpose from the workflow
- Home screen MUST include something actionable: recordList, stat, form, or primary button
- Prefer: one context block (hero OR text OR stat) + one interactive block (form OR recordList OR button)
- Avoid stacking redundant components (hero + text saying the same thing)

### Navigation
- Navigation structure follows the workflow — user always knows where they are in the job
- Tab labels name the workflow step in product language
`;

const COPY_FIELDS = ["body", "title", "emptyText"] as const;

function initialScreen(spec: AppSpec) {
  return spec.screens.find((screen) => screen.id === spec.navigation.initialScreenId) ?? spec.screens[0];
}

function homeIsUseful(spec: AppSpec): string | null {
  const home = initialScreen(spec);
  if (!home) return "missing home screen";
  const useful = new Set(["recordList", "timeline", "form", "stat", "button"]);
  if (!home.components.some((component) => useful.has(component.type))) {
    return "home screen has no actionable component (list, form, stat, or button)";
  }
  return null;
}

function collectionsAreWired(spec: AppSpec): string | null {
  for (const collection of spec.collections) {
    const hasList = spec.screens.some((screen) =>
      screen.components.some(
        (component) =>
          (component.type === "recordList" || component.type === "timeline")
          && component.collection === collection.id
      )
    );
    const hasForm = spec.screens.some((screen) =>
      screen.components.some(
        (component) => component.type === "form" && component.collection === collection.id
      )
    );
    if (!hasList && !hasForm) {
      return `collection "${collection.id}" has no list or form — data would be invisible`;
    }
  }
  return null;
}

function requiredActionsWired(spec: AppSpec, requirements: ProductRequirements): string | null {
  const hasCreate = spec.actions.some((action) => action.type === "createRecord");
  const needsCreate = requirements.mustHaveActions.some((action) =>
    /create|add|log|record|submit|mark|file|pick|enter|save/i.test(action)
  );
  if (needsCreate && !hasCreate) {
    return "missing createRecord action for a core logging workflow";
  }
  return null;
}

function bindingIssues(spec: AppSpec): string | null {
  for (const screen of spec.screens) {
    for (const component of screen.components) {
      for (const field of COPY_FIELDS) {
        const text = component[field];
        if (hasUnsupportedCopyBinding(text)) {
          return `template syntax in ${component.id}.${field} — use recordList for live data`;
        }
      }
      if (component.type === "stat" && !isValidStatBinding(component.value)) {
        return `stat ${component.id} has invalid binding — use {{collections.id.count}} only`;
      }
      if (component.type === "aiResult" && hasAnyBinding(component.body)) {
        return `aiResult ${component.id} must use static copy, not bindings`;
      }
    }
  }
  return null;
}

export function looksIncoherent(spec: AppSpec, requirements: ProductRequirements): string | null {
  const binding = bindingIssues(spec);
  if (binding) return binding;

  const actionIds = new Set(spec.actions.map((action) => action.id));
  const screenIds = new Set(spec.screens.map((screen) => screen.id));

  for (const screen of spec.screens) {
    for (const component of screen.components) {
      if ((component.type === "form" || component.type === "button") && component.actionId) {
        if (!actionIds.has(component.actionId)) return `orphan actionId ${component.actionId}`;
      }
      if (component.type === "form" && component.actionId) {
        const action = spec.actions.find((item) => item.id === component.actionId);
        if (action?.type !== "createRecord" && action?.type !== "updateRecord") {
          return `form ${component.id} not wired to create/update`;
        }
      }
    }
  }

  for (const action of spec.actions) {
    if (action.type === "navigate" && action.target && !screenIds.has(action.target)) {
      return `navigate to missing screen ${action.target}`;
    }
    if (["showToast", "mockIntegration", "openUrl", "runAI"].includes(action.type)) {
      return `decorative action type ${action.type}`;
    }
  }

  const homeIssue = homeIsUseful(spec);
  if (homeIssue) return homeIssue;

  const collectionIssue = collectionsAreWired(spec);
  if (collectionIssue) return collectionIssue;

  const actionIssue = requiredActionsWired(spec, requirements);
  if (actionIssue) return actionIssue;

  if (spec.screens.length > requirements.primaryWorkflow.length + 2) {
    return "too many screens vs workflow";
  }

  const componentCount = spec.screens.reduce((total, screen) => total + screen.components.length, 0);
  if (componentCount > 30) return "too many components — likely random UI";

  const buttons = spec.screens.flatMap((screen) => screen.components.filter((component) => component.type === "button"));
  if (buttons.length > 5) return "too many standalone buttons";

  return null;
}
