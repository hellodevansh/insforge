/** Per-session studio accent — fresh feel without rebuilding the whole UI. */
export type StudioTheme = {
  id: string;
  name: string;
  accent: string;
  accentSoft: string;
  accentGlow: string;
  warm: string;
  orbA: string;
  orbB: string;
};

export const STUDIO_THEMES: StudioTheme[] = [
  {
    id: "ember",
    name: "Ember",
    accent: "#FF5C33",
    accentSoft: "#FF8F73",
    accentGlow: "rgba(255, 92, 51, 0.35)",
    warm: "#F5D0A4",
    orbA: "rgba(255, 92, 51, 0.28)",
    orbB: "rgba(245, 208, 164, 0.18)"
  },
  {
    id: "tide",
    name: "Tide",
    accent: "#2DD4BF",
    accentSoft: "#5EEAD4",
    accentGlow: "rgba(45, 212, 191, 0.32)",
    warm: "#FDE68A",
    orbA: "rgba(45, 212, 191, 0.22)",
    orbB: "rgba(253, 230, 138, 0.14)"
  },
  {
    id: "volt",
    name: "Volt",
    accent: "#CBFF00",
    accentSoft: "#E4FF66",
    accentGlow: "rgba(203, 255, 0, 0.22)",
    warm: "#FFF8E7",
    orbA: "rgba(203, 255, 0, 0.15)",
    orbB: "rgba(255, 248, 231, 0.08)"
  },
  {
    id: "rose",
    name: "Rose",
    accent: "#FF4D8D",
    accentSoft: "#FF85B3",
    accentGlow: "rgba(255, 77, 141, 0.28)",
    warm: "#FFD6E8",
    orbA: "rgba(255, 77, 141, 0.2)",
    orbB: "rgba(255, 214, 232, 0.12)"
  }
];

export const DEFAULT_STUDIO_THEME = STUDIO_THEMES[0];

export function pickStudioTheme(seed: string): StudioTheme {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return STUDIO_THEMES[hash % STUDIO_THEMES.length];
}

/** Stable on server; random per tab after hydration. */
export function pickSessionStudioTheme(): StudioTheme {
  if (typeof window === "undefined") return DEFAULT_STUDIO_THEME;
  const stored = sessionStorage.getItem("summon-studio-theme");
  if (stored) {
    const match = STUDIO_THEMES.find((theme) => theme.id === stored);
    if (match) return match;
  }
  const picked = STUDIO_THEMES[Math.floor(Math.random() * STUDIO_THEMES.length)];
  sessionStorage.setItem("summon-studio-theme", picked.id);
  return picked;
}

export function applyStudioTheme(theme: StudioTheme) {
  const root = document.documentElement;
  root.style.setProperty("--accent", theme.accentSoft);
  root.style.setProperty("--accent-strong", theme.accent);
  root.style.setProperty("--accent-glow", theme.accentGlow);
  root.style.setProperty("--warm", theme.warm);
  root.dataset.studioTheme = theme.id;
}
