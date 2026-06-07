import type { AppSpec } from "./index";
import { resolveScreenId } from "./action-runtime";

export function tabScreenIds(spec: AppSpec): Set<string> {
  return new Set(spec.navigation.tabs?.map((tab) => tab.screenId) ?? []);
}

export function screenIsReachableViaTabs(spec: AppSpec, screenId: string): boolean {
  const id = resolveScreenId(spec, screenId);
  return tabScreenIds(spec).has(id);
}

/** True when the user is on a stack screen with no tab — show header back. */
export function canNavigateBack(spec: AppSpec, currentScreenId?: string, navStack: string[] = []): boolean {
  const current = resolveScreenId(spec, currentScreenId);
  const home = resolveScreenId(spec);
  if (navStack.length > 0) return true;
  if (current === home) return false;
  return !screenIsReachableViaTabs(spec, current);
}

/** Push current screen before navigating deeper (tabs reset the stack). */
export function nextNavigationStack(
  spec: AppSpec,
  stack: string[],
  fromScreenId: string | undefined,
  toScreenId: string
): string[] {
  const from = resolveScreenId(spec, fromScreenId);
  const to = resolveScreenId(spec, toScreenId);
  if (from === to) return stack;

  const tabs = tabScreenIds(spec);
  if (tabs.has(to)) return [];

  const home = resolveScreenId(spec);
  if (to === home) return [];

  if (from === home && !tabs.has(from)) return [home];
  if (!stack.length || stack[stack.length - 1] !== from) return [...stack, from];
  return stack;
}

export function resolveBackTarget(spec: AppSpec, stack: string[]): string {
  const home = resolveScreenId(spec);
  for (let index = stack.length - 1; index >= 0; index -= 1) {
    const candidate = stack[index];
    if (spec.screens.some((screen) => screen.id === candidate)) return candidate;
  }
  return home;
}

export function popNavigationStack(stack: string[]): { stack: string[]; target?: string } {
  if (!stack.length) return { stack: [] };
  const target = stack[stack.length - 1];
  return { stack: stack.slice(0, -1), target };
}

/** After saving, land on the list but keep home as the back target. */
export function stackAfterCreateRecord(spec: AppSpec): string[] {
  return [resolveScreenId(spec)];
}

export function listScreenForCollection(spec: AppSpec, collectionId: string): string | undefined {
  return spec.screens.find((screen) =>
    screen.components.some(
      (component) =>
        (component.type === "recordList" || component.type === "timeline")
        && component.collection === collectionId
    )
  )?.id;
}

/** Screens that are not home and not in the tab bar need an explicit back affordance in the spec. */
export function screensNeedingBackButton(spec: AppSpec): string[] {
  const home = resolveScreenId(spec);
  const tabs = tabScreenIds(spec);
  return spec.screens
    .map((screen) => screen.id)
    .filter((screenId) => screenId !== home && !tabs.has(screenId));
}
