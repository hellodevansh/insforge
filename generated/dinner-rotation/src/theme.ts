// Theme preserved from the validated Summon AppSpec (see appspec.json).
export type ThemeMode = "light" | "dark";
export type ThemeRadius = "sharp" | "soft" | "round";

export type Theme = {
  mode: ThemeMode;
  primary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  radius: ThemeRadius;
};

export const theme: Theme = {
  mode: "light",
  primary: "#126BFF",
  accent: "#FF5C8A",
  background: "#F3F5FA",
  surface: "#FFFFFF",
  text: "#101424",
  radius: "soft"
};

export const radiusValue: number =
  theme.radius === "round" ? 24 : theme.radius === "soft" ? 14 : 4;

// Translucent helpers derived from the theme palette.
export const mutedText = `${theme.text}99`;
export const faintText = `${theme.text}66`;
export const hairline = `${theme.text}14`;
