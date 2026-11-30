// src/lib/i18n.ts
// Zero-dependency i18n helper — reads from src/locales/id.json
import strings from "@/locales/id.json";

type StringKey = keyof typeof strings;

/**
 * Returns the localised string for the given key.
 * Falls back to the raw key when missing so the app never crashes.
 */
export function t(key: StringKey): string {
  return (strings as Record<string, string>)[key] ?? key;
}
