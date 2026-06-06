import { appSpec, type AppSpecTheme } from "./appSpec";

// The generated theme is preserved verbatim from the validated AppSpec so the
// standalone app looks identical to the interactive Summon runtime.
export const theme: AppSpecTheme = appSpec.theme;

export const radius =
  theme.radius === "round" ? 24 : theme.radius === "soft" ? 14 : 4;

// A translucent variant of the text colour, handy for muted captions and
// placeholders. The runtime used the same `${color}66` convention.
export const mutedText = `${theme.text}99`;
export const faintText = `${theme.text}66`;
export const hairline = `${theme.text}1A`;

export const appEmoji = appSpec.metadata.emojiIcon;
