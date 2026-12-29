import {
  DEFAULT_PRESET,
  ENTITY_KEYS,
  LANGUAGES,
  PRESET_ENTITIES,
  PRESETS,
} from "./constants.js";

const DURATION_KEY_RE = /^duracion_[a-z0-9_]+_(min|seg)$/;
const LANG_SET = new Set(LANGUAGES);

export function normalizePreset(value) {
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (PRESETS.includes(normalized)) return normalized;
  }
  return DEFAULT_PRESET;
}

export function presetDefaults(preset) {
  return PRESET_ENTITIES[normalizePreset(preset)] || {};
}

function normalizeLanguage(value) {
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (LANG_SET.has(normalized)) return normalized;
  }
  return "auto";
}

/**
 * Resuelve la configuración combinando el preset con los overrides de YAML.
 *
 * - `entities`: mapa plano rol -> entity_id. Las claves no indicadas toman el
 *   valor del preset; una cadena vacía desactiva esa función.
 * - Las claves `duracion_<programa>_(min|seg)` permiten añadir programas
 *   adicionales sin tocar el código.
 */
export function resolveConfig(config) {
  const cfg =
    config && typeof config === "object" && !Array.isArray(config) ? config : {};
  const preset = normalizePreset(cfg.preset);
  const defaults = PRESET_ENTITIES[preset] || {};
  const raw =
    cfg.entities && typeof cfg.entities === "object" && !Array.isArray(cfg.entities)
      ? cfg.entities
      : {};

  const keys = new Set([
    ...ENTITY_KEYS,
    ...Object.keys(raw).filter((key) => DURATION_KEY_RE.test(key)),
  ]);
  const entities = {};
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(raw, key)) {
      entities[key] = raw[key] == null ? "" : String(raw[key]).trim();
    } else {
      entities[key] = defaults[key] ?? "";
    }
  }

  return {
    preset,
    title: typeof cfg.title === "string" ? cfg.title.trim() : "",
    icon: typeof cfg.icon === "string" ? cfg.icon.trim() : "",
    language: normalizeLanguage(cfg.language),
    show_programs: cfg.show_programs !== false,
    show_durations: cfg.show_durations !== false,
    show_controls: cfg.show_controls !== false,
    show_schedule: cfg.show_schedule !== false,
    show_energy: cfg.show_energy !== false,
    entities,
  };
}

/** Lista ordenada de claves de entidad relevantes para una configuración. */
export function configuredEntityIds(resolved) {
  return Object.entries(resolved.entities || {})
    .filter(([, id]) => Boolean(id))
    .map(([key, id]) => ({ key, id }));
}
