import en from "./translations/en.json" with { type: "json" };
import es from "./translations/es.json" with { type: "json" };
import ca from "./translations/ca.json" with { type: "json" };

export const TRANSLATIONS = { en, es, ca };
const SUPPORTED = new Set(Object.keys(TRANSLATIONS));

/**
 * Resuelve el idioma de la tarjeta.
 * `override` viene de la configuración ("auto" sigue a Home Assistant).
 */
export function resolveLanguage(hass, override) {
  const baseOf = (value) => String(value).toLowerCase().split(/[-_]/)[0];
  const overrideBase = override && override !== "auto" ? baseOf(override) : "";
  if (SUPPORTED.has(overrideBase)) return overrideBase;
  const hassBase = baseOf(hass?.language || hass?.locale?.language || "en");
  return SUPPORTED.has(hassBase) ? hassBase : "en";
}

/** Traduce `key` a `lang` interpolando `{placeholders}` desde `vars`. */
export function t(lang, key, vars) {
  const map = TRANSLATIONS[lang] || TRANSLATIONS.en;
  let text = map[key] ?? TRANSLATIONS.en[key] ?? key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}
