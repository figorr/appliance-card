import {
  ACCENT_COLORS,
  DEFAULT_PRESET,
  ENTITY_KEYS,
  LANGUAGES,
  PRESET_ENTITIES,
  PRESETS,
} from "./constants.js";

const DURATION_KEY_RE = /^duracion_[a-z0-9_]+_(min|seg)$/;
const LANG_SET = new Set(LANGUAGES);
const COLOR_SET = new Set(ACCENT_COLORS.map((color) => color.id));

/** Devuelve un color de la paleta o "" si no es válido (se usará el del preset). */
export function normalizeColor(value) {
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (COLOR_SET.has(normalized)) return normalized;
  }
  return "";
}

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
    color: normalizeColor(cfg.color),
    storage_key: typeof cfg.storage_key === "string" ? cfg.storage_key.trim() : "",
    language: normalizeLanguage(cfg.language),
    show_programs: cfg.show_programs !== false,
    show_durations: cfg.show_durations !== false,
    show_controls: cfg.show_controls !== false,
    show_schedule: cfg.show_schedule !== false,
    show_energy: cfg.show_energy !== false,
    entities,
  };
}

/** Convierte texto libre en un prefijo de entidad válido ("Secadora" → "secadora"). */
export function normalizeEntityPrefix(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/**
 * Genera el mapa de entidades estándar a partir de un prefijo, siguiendo el
 * mismo patrón que los presets (switch.<p>, timer.<p>_tiempo, …). Devuelve
 * `null` si el prefijo queda vacío. El botón SwitchBot no se incluye.
 */
export function entitiesFromPrefix(prefix) {
  const p = normalizeEntityPrefix(prefix);
  if (!p) return null;
  const plural = p.endsWith("s") ? p : /[aeiou]$/.test(p) ? `${p}s` : `${p}es`;
  return {
    power: `switch.${p}`,
    timer: `timer.${p}_tiempo`,
    programa: `input_select.${p}_programa`,
    auto_hoy: `input_boolean.${p}_auto_hoy`,
    auto_manana: `input_boolean.${p}_auto_manana`,
    auto_horas: `input_boolean.${p}_horas`,
    hora: `input_datetime.${p}_horas`,
    potencia: `sensor.${p}_power`,
    consumo_hoy: `sensor.${p}_consumo_diario`,
    consumo_mes: `sensor.${p}_consumo_mensual`,
    ciclos_mes: `counter.numero_${plural}_mes`,
    duracion_normal_min: `input_number.${p}_normal_duracion_min`,
    duracion_normal_seg: `input_number.${p}_normal_duracion_seg`,
    duracion_express_min: `input_number.${p}_express_duracion_min`,
    duracion_express_seg: `input_number.${p}_express_duracion_seg`,
  };
}

/** Lista ordenada de claves de entidad relevantes para una configuración. */
export function configuredEntityIds(resolved) {
  return Object.entries(resolved.entities || {})
    .filter(([, id]) => Boolean(id))
    .map(([key, id]) => ({ key, id }));
}
