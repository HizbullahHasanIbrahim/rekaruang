// src/lib/constants.ts
// Central conversion constants for the 3D engine.
// All UI/state/DB values are in centimetres. Convert to metres for Three.js.

/** Multiply cm → metres for Three.js geometry */
export const CM_TO_M = 0.01;

/** Board thickness in cm (desk tops, shelf boards, drawer faces) */
export const BOARD_THICKNESS_CM = 2.5;

/** Desk leg cross-section in cm */
export const LEG_SIZE_CM = 4;

/** Night mode ambient colour */
export const NIGHT_AMBIENT_COLOR = "#1E2433";

/** Max active dynamic lights in night mode */
export const MAX_NIGHT_LIGHTS = 4;

/** Light colours for warm/neutral/cool presets */
export const LIGHT_COLORS = {
  warm:    "#FFC87A",
  neutral: "#FFFFFF",
  cool:    "#B8D4FF",
} as const;

export type LightColorPreset = keyof typeof LIGHT_COLORS;
