/**
 * Appliance Card - constantes compartidas.
 *
 * Tarjeta personalizada de Home Assistant para controlar electrodomésticos
 * conectados a un Shelly Plug S (lavadora, lavavajillas, ...):
 *   - Estado, cuenta atrás del temporizador y programa seleccionado.
 *   - Enchufe, botón SwitchBot opcional y duraciones de programa editables.
 *   - Programación (Hoy / Mañana / Horas) y consumos.
 *
 * Licencia: MIT
 */

export const CARD_VERSION = "1.8.0";
export const CARD_TAG = "appliance-card";
export const EDITOR_TAG = "appliance-card-editor";

export const DEFAULT_PRESET = "lavadora";
export const PRESETS = ["lavadora", "lavavajillas", "secadora", "custom"];

export const PRESET_META = {
  lavadora: { titleKey: "preset_lavadora", icon: "mdi:washing-machine", tone: "blue" },
  lavavajillas: { titleKey: "preset_lavavajillas", icon: "mdi:dishwasher", tone: "teal" },
  secadora: { titleKey: "preset_secadora", icon: "mdi:tumble-dryer", tone: "amber" },
  custom: { titleKey: "preset_custom", icon: "mdi:power-plug-outline", tone: "violet" },
};

/**
 * Paleta de colores de acento disponibles con la opción `color`.
 * `accent` se usa para brillos, foco y bordes; `stops` genera el degradado
 * del logo, del programa activo y de los botones principales.
 */
export const ACCENT_COLORS = [
  { id: "blue", accent: "#0ea5e9", stops: ["#06b6d4", "#0ea5e9", "#6366f1"] },
  { id: "teal", accent: "#0d9488", stops: ["#10b981", "#14b8a6", "#0ea5e9"] },
  { id: "violet", accent: "#7c3aed", stops: ["#8b5cf6", "#6366f1", "#3b82f6"] },
  { id: "green", accent: "#16a34a", stops: ["#22c55e", "#16a34a", "#047857"] },
  { id: "lime", accent: "#65a30d", stops: ["#a3e635", "#84cc16", "#4d7c0f"] },
  { id: "amber", accent: "#d97706", stops: ["#fbbf24", "#f59e0b", "#d97706"] },
  { id: "orange", accent: "#ea580c", stops: ["#fb923c", "#f97316", "#ea580c"] },
  { id: "red", accent: "#dc2626", stops: ["#f87171", "#ef4444", "#dc2626"] },
  { id: "pink", accent: "#db2777", stops: ["#f472b6", "#ec4899", "#db2777"] },
  { id: "indigo", accent: "#4f46e5", stops: ["#818cf8", "#6366f1", "#4f46e5"] },
  { id: "cyan", accent: "#0891b2", stops: ["#22d3ee", "#06b6d4", "#0284c7"] },
  { id: "slate", accent: "#475569", stops: ["#94a3b8", "#64748b", "#475569"] },
];

function presetEntities(prefix, boton, plural) {
  return {
    power: `switch.${prefix}`,
    boton,
    timer: `timer.${prefix}_tiempo`,
    programa: `input_select.${prefix}_programa`,
    auto_hoy: `input_boolean.${prefix}_auto_hoy`,
    auto_manana: `input_boolean.${prefix}_auto_manana`,
    auto_horas: `input_boolean.${prefix}_horas`,
    hora: `input_datetime.${prefix}_horas`,
    potencia: `sensor.${prefix}_power`,
    consumo_hoy: `sensor.${prefix}_consumo_diario`,
    consumo_mes: `sensor.${prefix}_consumo_mensual`,
    ciclos_mes: `counter.numero_${plural}_mes`,
    duracion_normal_min: `input_number.${prefix}_normal_duracion_min`,
    duracion_normal_seg: `input_number.${prefix}_normal_duracion_seg`,
    duracion_express_min: `input_number.${prefix}_express_duracion_min`,
    duracion_express_seg: `input_number.${prefix}_express_duracion_seg`,
  };
}

export const PRESET_ENTITIES = {
  lavadora: presetEntities("lavadora", "switch.boton_lavadora", "lavadoras"),
  lavavajillas: presetEntities("lavavajillas", "", "lavavajillas"),
  secadora: presetEntities("secadora", "", "secadoras"),
  custom: {},
};

export const ENTITY_KEYS = Object.keys(PRESET_ENTITIES.lavadora);

/** Agrupación de entidades para el editor visual. */
export const ENTITY_GROUPS = [
  {
    id: "main",
    titleKey: "editor_group_main",
    icon: "mdi:power-plug-outline",
    keys: ["power", "boton", "timer"],
  },
  {
    id: "program",
    titleKey: "editor_group_program",
    icon: "mdi:tune-variant",
    keys: [
      "programa",
      "duracion_normal_min",
      "duracion_normal_seg",
      "duracion_express_min",
      "duracion_express_seg",
    ],
  },
  {
    id: "schedule",
    titleKey: "editor_group_schedule",
    icon: "mdi:calendar-clock",
    keys: ["auto_hoy", "auto_manana", "auto_horas", "hora"],
  },
  {
    id: "energy",
    titleKey: "editor_group_energy",
    icon: "mdi:flash",
    keys: ["potencia", "consumo_hoy", "consumo_mes", "ciclos_mes"],
  },
];

export const UNAVAILABLE_STATES = new Set(["unavailable", "unknown"]);

export const PENDING_TIMEOUT_MS = 8000;
export const ERROR_TIMEOUT_MS = 9000;
export const FLASH_TIMEOUT_MS = 3200;
/** Tiempo que el botón SwitchBot permanece iluminado tras pulsarlo. */
export const BOTON_HIGHLIGHT_MS = 2500;
/** Tiempo que se muestra el aviso de duraciones guardadas. */
export const SAVED_NOTE_MS = 2600;

/** Secciones plegables, en orden de visualización. */
export const SECTION_KEYS = ["programs", "controls", "schedule", "energy"];
/** Prefijo de la clave de datos de usuario / localStorage con el estado plegado. */
export const SECTIONS_STORAGE_PREFIX = "appliance-card-sections";

/**
 * Incremento de los botones −/+ del editor de duraciones. La edición numérica
 * directa y el valor final se ajustan al min/max/step reales del input_number.
 */
export const DURATION_STEP = { min: 1, seg: 5 };

export const SCHEDULE_MODES = [
  {
    key: "auto_hoy",
    labelKey: "mode_hoy",
    descKey: "best_hour",
    icon: "mdi:calendar-clock",
  },
  {
    key: "auto_manana",
    labelKey: "mode_manana",
    descKey: "best_hour",
    icon: "mdi:calendar-arrow-right",
  },
  {
    key: "auto_horas",
    labelKey: "mode_horas",
    descKey: "fixed_time",
    icon: "mdi:clock-outline",
  },
];

export const ENERGY_METRICS = [
  { key: "potencia", icon: "mdi:flash", labelKey: "metric_power", fallbackUnit: "W", digits: "auto" },
  { key: "consumo_hoy", icon: "mdi:calendar-today", labelKey: "metric_today", fallbackUnit: "kWh", digits: 2 },
  { key: "consumo_mes", icon: "mdi:calendar-month-outline", labelKey: "metric_month", fallbackUnit: "kWh", digits: 2 },
  { key: "ciclos_mes", icon: "mdi:counter", labelKey: "metric_cycles", fallbackUnit: "", digits: 0 },
];

/** Dominios permitidos por campo del editor. */
export const ENTITY_DOMAINS = {
  power: "switch",
  boton: "switch",
  timer: "timer",
  programa: "input_select",
  auto_hoy: "input_boolean",
  auto_manana: "input_boolean",
  auto_horas: "input_boolean",
  hora: "input_datetime",
  potencia: "sensor",
  consumo_hoy: "sensor",
  consumo_mes: "sensor",
  ciclos_mes: "counter",
  duracion_normal_min: "input_number",
  duracion_normal_seg: "input_number",
  duracion_express_min: "input_number",
  duracion_express_seg: "input_number",
};

export const OPTIONAL_ENTITY_KEYS = new Set(["boton"]);

export const LANGUAGES = ["auto", "es", "en", "ca"];
