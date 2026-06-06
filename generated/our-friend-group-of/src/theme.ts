import { appSpec } from "./spec";

export const theme = appSpec.theme;

export const radius = theme.radius === "round" ? 24 : theme.radius === "soft" ? 14 : 4;

/** Rotation of the six friends, used by the "whose turn is next" workflow. */
export const dinnerGroup = ["Ava", "Ben", "Cleo", "Dev", "Esme", "Finn"];
