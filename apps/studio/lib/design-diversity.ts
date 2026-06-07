/** Per-build creative constraints so every app looks and navigates differently. */

export type DesignMandate = {
  id: string;
  mode: "light" | "dark";
  navigation: "tabs" | "stack";
  tabCount: 2 | 4 | null;
  radius: "sharp" | "soft" | "round";
  paletteFamily: string;
  layoutArchetype: string;
  wowMoment: string;
  colorHints: string[];
  forbidden: string[];
};

const PALETTES = [
  { family: "warm editorial", hints: ["#FAF6EF background", "#1A1208 text", "#C45C26 primary", "#2D6A4F accent"], forbidden: ["#08090D", "#B9FF66", "charcoal + neon green"] },
  { family: "clinical light", hints: ["#F7F9FC background", "#0F172A text", "#2563EB primary", "#0EA5E9 accent"], forbidden: ["#08130C", "pure black background"] },
  { family: "candy pop", hints: ["#FFF0F6 background", "#2B1220 text", "#FF4D8D primary", "#7C3AED accent"], forbidden: ["dark grey UI", "monochrome"] },
  { family: "forest parchment", hints: ["#F3F0E8 background", "#1C2B1A text", "#3D5A3A primary", "#B8860B accent"], forbidden: ["#08090D", "neon accents"] },
  { family: "midnight ink", hints: ["#0B1020 background", "#E8EDFF text", "#6C8CFF primary", "#FF6B6B accent"], forbidden: ["#B9FF66", "#83F28F", "Summon green"] },
  { family: "sunset paper", hints: ["#FFF8F0 background", "#3D1F0F text", "#E85D04 primary", "#F48C06 accent"], forbidden: ["dark mode", "#08090D"] },
  { family: "brutalist mono", hints: ["#FFFFFF background", "#000000 text", "#000000 primary", "#FF0000 accent"], forbidden: ["rounded corners everywhere", "soft grey dark UI"] },
  { family: "ocean breeze", hints: ["#E8F4F8 background", "#0A3D4A text", "#0891B2 primary", "#14B8A6 accent"], forbidden: ["#08130C", "three-tab dark bar"] },
  { family: "lavender studio", hints: ["#F5F0FF background", "#2E1065 text", "#7C3AED primary", "#DB2777 accent"], forbidden: ["charcoal cards", "generic dark"] },
  { family: "retro terminal", hints: ["#0D1117 background", "#33FF99 text", "#33FF99 primary", "#FFB000 accent"], forbidden: ["bottom tab bar cliché", "#B9FF66"] },
  { family: "luxury noir", hints: ["#0A0A0B background", "#F5F0E8 text", "#D4AF37 primary", "#8B0000 accent"], forbidden: ["neon green", "generic SaaS purple"] },
  { family: "art deco coral", hints: ["#1B1B2F background", "#FFF5E6 text", "#FF6F61 primary", "#C9A227 accent"], forbidden: ["flat grey cards", "3-tab bar"] },
  { family: "organic meadow", hints: ["#F7FBF4 background", "#1A2E1A text", "#4A7C59 primary", "#E8A838 accent"], forbidden: ["dark mode default", "#08090D"] },
  { family: "electric magazine", hints: ["#FFFCF5 background", "#111111 text", "#FF3300 primary", "#0055FF accent"], forbidden: ["timid pastels only", "hero on every screen"] }
];

const WOW_MOMENTS = [
  "dramatic gradient hero with oversized display type",
  "asymmetric stat row with one accent number 2× size",
  "editorial empty state with witty one-liner and emoji",
  "bold color-block card stack with left accent stripe",
  "single progress ring as the visual anchor",
  "timeline with alternating emphasis on latest item",
  "aiResult panel styled like a premium notification"
];

const ARCHETYPES = [
  "single hub screen with stack navigation for create/detail flows",
  "dashboard with stats row and quick actions — no hero on every screen",
  "feed-first timeline as the home experience",
  "wizard-style stack: list → detail → action without bottom tabs",
  "two-tab split: browse vs act (not three equal tabs)",
  "four-tab utility with distinct verbs on each tab",
  "minimal stack: one list screen + one form pushed on top"
];

function pick<T>(items: T[], seed: number) {
  return items[seed % items.length]!;
}

export function createDesignMandate(seedInput?: string): DesignMandate {
  const seed = seedInput
    ? [...seedInput].reduce((acc, char) => acc + char.charCodeAt(0), 0)
    : Math.floor(Math.random() * 10_000);

  const palette = pick(PALETTES, seed);
  const useDark = palette.family.includes("midnight") || palette.family.includes("terminal")
    ? true
    : palette.family.includes("sunset") || palette.family.includes("brutalist") || palette.family.includes("candy") || palette.family.includes("clinical") || palette.family.includes("forest") || palette.family.includes("ocean") || palette.family.includes("lavender") || palette.family.includes("warm")
      ? seed % 3 !== 0 ? false : seed % 5 === 0
      : seed % 2 === 0;

  const navigation: "tabs" | "stack" = seed % 4 === 0 ? "stack" : "tabs";
  const tabCount: 2 | 4 | null = navigation === "stack" ? null : seed % 3 === 0 ? 4 : 2;
  const radius = pick(["sharp", "soft", "round"] as const, seed + 1);

  return {
    id: `mandate-${seed}`,
    mode: useDark ? "dark" : "light",
    navigation,
    tabCount,
    radius,
    paletteFamily: palette.family,
    layoutArchetype: pick(ARCHETYPES, seed + 2),
    wowMoment: pick(WOW_MOMENTS, seed + 3),
    colorHints: palette.hints,
    forbidden: [
      ...palette.forbidden,
      "default 3-tab bottom bar (Home / Create / Pulse pattern)",
      "reuse Summon studio colors (#08090D, #B9FF66)",
      "same layout as previous Summon apps"
    ]
  };
}

export function formatDesignMandate(mandate: DesignMandate) {
  return `
## Design mandate for THIS app only (mandatory — do not ignore)

- Theme mode: **${mandate.mode}** (background and surfaces must match this mode)
- Navigation: **${mandate.navigation}**${mandate.tabCount ? ` with exactly **${mandate.tabCount}** tabs` : " — no bottom tab bar"}
- Corner radius: **${mandate.radius}**
- Palette family: **${mandate.paletteFamily}**
- Suggested colors: ${mandate.colorHints.join("; ")}
- Layout archetype: ${mandate.layoutArchetype}
- Signature wow moment (build this prominently on the first screen): ${mandate.wowMoment}

Forbidden for this build:
${mandate.forbidden.map((item) => `- ${item}`).join("\n")}

Vary component mix across screens. Do NOT put a hero block on every screen. At least one screen should use a different component lead (stat, timeline, card grid, emptyState, aiResult).
`.trim();
}

/** Reject specs that match the repetitive "dark + 3 tabs + startup palette" pattern. */
export function looksSamey(spec: import("@summon/contracts").AppSpec): string | null {
  const tabs = spec.navigation.tabs ?? [];
  const tabLabels = tabs.map((t) => t.label.toLowerCase());
  const genericTabs = ["home", "create", "pulse", "now", "settings", "add", "feed", "profile"];
  const genericHits = tabLabels.filter((l) => genericTabs.includes(l)).length;
  if (genericHits >= 2) return "generic tab labels";

  const screenIds = spec.screens.map((s) => s.id.toLowerCase());
  if (screenIds.includes("home") && screenIds.includes("create") && screenIds.includes("pulse")) {
    return "template screen ids (home/create/pulse)";
  }

  const hasOnlyItems = spec.collections.length === 1 && spec.collections[0]?.id === "items";
  const fields = spec.collections[0]?.fields.map((f) => f.id) ?? [];
  if (hasOnlyItems && fields.includes("title") && fields.includes("note") && fields.includes("score")) {
    return "generic items collection";
  }

  if (spec.theme.mode === "dark" && tabs.length === 3) return "dark mode with exactly 3 tabs";

  const bg = spec.theme.background.toLowerCase();
  const primary = spec.theme.primary.toLowerCase();
  if (bg.startsWith("#08") && (primary.includes("ff66") || primary.includes("f28f") || primary.includes("83f2"))) {
    return "Summon default dark+green palette";
  }

  const heroScreens = spec.screens.filter((screen) => screen.components.some((c) => c.type === "hero")).length;
  if (heroScreens >= spec.screens.length && spec.screens.length > 1) return "hero on every screen";

  const componentTypes = new Set(spec.screens.flatMap((s) => s.components.map((c) => c.type)));
  if (componentTypes.size < 3) return "too few component types";

  return null;
}
