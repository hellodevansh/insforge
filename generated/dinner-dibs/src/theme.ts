import type { AppSpec } from "@summon/contracts";
import { appSpec } from "./appSpec";

export const theme: AppSpec["theme"] = appSpec.theme;

export const radius = theme.radius === "round" ? 24 : theme.radius === "soft" ? 14 : 4;

/** A translucent variant of the text color, useful for muted copy and borders. */
export const muted = `${theme.text}99`;
export const faint = `${theme.text}22`;
